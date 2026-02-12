import {
  getStripeStatus,
  installStripe,
  listConnectors,
  removeConnector,
  removeStripe,
  setConnector,
} from "./api.js";
import {
  type ConnectorResource,
  type IntegrationType,
  type SetConnectorResponse,
  STRIPE_CONNECTOR_TYPE,
} from "./schema.js";

type SharedSyncResult =
  | { type: IntegrationType; action: "synced" }
  | { type: IntegrationType; action: "removed" }
  | { type: IntegrationType; action: "error"; error: string };

export type OAuthSyncResult = {
  type: IntegrationType;
  action: "needs_oauth";
  redirectUrl: string;
  connectionId: string;
};

export type StripeSyncResult = {
  type: "stripe";
  action: "installed";
  claimUrl?: string;
};

export type ConnectorSyncResult =
  | SharedSyncResult
  | OAuthSyncResult
  | StripeSyncResult;

export interface PushConnectorsResponse {
  results: ConnectorSyncResult[];
}

export async function pushConnectors(
  connectors: ConnectorResource[]
): Promise<PushConnectorsResponse> {
  const stripeConnector = connectors.find(
    (c) => c.type === STRIPE_CONNECTOR_TYPE
  );
  const oauthConnectors = connectors.filter(
    (c) => c.type !== STRIPE_CONNECTOR_TYPE
  );

  const oauthResults = await syncOAuthConnectors(oauthConnectors);
  const stripeResult = await syncStripeConnector(stripeConnector);

  const results = [...oauthResults];
  if (stripeResult) {
    results.push(stripeResult);
  }

  return { results };
}

async function syncOAuthConnectors(
  connectors: ConnectorResource[]
): Promise<ConnectorSyncResult[]> {
  const results: ConnectorSyncResult[] = [];
  const upstream = await listConnectors();
  const localTypes = new Set(connectors.map((c) => c.type));

  for (const connector of connectors) {
    try {
      const response = await setConnector(
        connector.type,
        connector.scopes ?? []
      );
      results.push(setResponseToResult(connector.type, response));
    } catch (err) {
      results.push({
        type: connector.type,
        action: "error",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  for (const upstreamConnector of upstream.integrations) {
    if (!localTypes.has(upstreamConnector.integration_type)) {
      try {
        await removeConnector(upstreamConnector.integration_type);
        results.push({
          type: upstreamConnector.integration_type,
          action: "removed",
        });
      } catch (err) {
        results.push({
          type: upstreamConnector.integration_type,
          action: "error",
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return results;
}

async function syncStripeConnector(
  localStripe: ConnectorResource | undefined
): Promise<ConnectorSyncResult | null> {
  const remoteStatus = await fetchStripeRemoteStatus();

  if (remoteStatus === "error") {
    return localStripe
      ? stripeError("Failed to check Stripe integration status")
      : null;
  }

  const isRemoteInstalled = remoteStatus.stripe_mode !== null;
  const needsInstall = localStripe && !isRemoteInstalled;
  const alreadySynced = localStripe && isRemoteInstalled;
  const needsRemoval = !localStripe && isRemoteInstalled;

  if (needsInstall) {
    return handleStripeInstall();
  }

  if (alreadySynced) {
    return stripeSynced();
  }

  if (needsRemoval) {
    return handleStripeRemoval();
  }

  return null;
}

async function fetchStripeRemoteStatus(): Promise<
  { stripe_mode: string | null; sandbox_claim_url?: string | null } | "error"
> {
  try {
    return await getStripeStatus();
  } catch {
    return "error";
  }
}

async function handleStripeInstall(): Promise<ConnectorSyncResult> {
  try {
    const result = await installStripe();
    return result.already_installed
      ? stripeSynced()
      : stripeInstalled(result.claim_url ?? undefined);
  } catch (err) {
    return stripeError(err instanceof Error ? err.message : String(err));
  }
}

async function handleStripeRemoval(): Promise<ConnectorSyncResult> {
  try {
    await removeStripe();
    return stripeRemoved();
  } catch (err) {
    return stripeError(err instanceof Error ? err.message : String(err));
  }
}

function stripeSynced(): SharedSyncResult {
  return { type: STRIPE_CONNECTOR_TYPE, action: "synced" };
}

function stripeInstalled(claimUrl?: string): StripeSyncResult {
  return { type: STRIPE_CONNECTOR_TYPE, action: "installed", claimUrl };
}

function stripeRemoved(): SharedSyncResult {
  return { type: STRIPE_CONNECTOR_TYPE, action: "removed" };
}

function stripeError(error: string): SharedSyncResult {
  return { type: STRIPE_CONNECTOR_TYPE, action: "error", error };
}

function setResponseToResult(
  type: IntegrationType,
  response: SetConnectorResponse
): ConnectorSyncResult {
  if (response.error === "different_user") {
    return {
      type,
      action: "error",
      error:
        response.error_message ||
        `Already connected by ${response.other_user_email ?? "another user"}`,
    };
  }

  if (response.already_authorized) {
    return { type, action: "synced" };
  }

  if (response.redirect_url) {
    return {
      type,
      action: "needs_oauth",
      redirectUrl: response.redirect_url,
      connectionId: response.connection_id ?? "",
    };
  }

  return { type, action: "synced" };
}
