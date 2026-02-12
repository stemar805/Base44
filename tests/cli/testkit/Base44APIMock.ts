import type { RequestHandler } from "msw";
import { HttpResponse, http } from "msw";
import { mswServer } from "./index.js";

const BASE_URL = "https://app.base44.com";

// ─── RESPONSE TYPES ──────────────────────────────────────────

interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

interface UserInfoResponse {
  email: string;
  name?: string;
}

interface EntitiesPushResponse {
  created: string[];
  updated: string[];
  deleted: string[];
}

interface FunctionsPushResponse {
  deployed: string[];
  deleted: string[];
  errors: Array<{ name: string; message: string }> | null;
}

interface SiteDeployResponse {
  app_url: string;
}

interface SiteUrlResponse {
  url: string;
}

interface AgentsPushResponse {
  created: string[];
  updated: string[];
  deleted: string[];
}

interface AgentsFetchResponse {
  items: Array<{ name: string; [key: string]: unknown }>;
  total: number;
}

interface ConnectorsListResponse {
  integrations: Array<{
    integration_type: string;
    status: string;
    scopes: string[];
    user_email?: string;
  }>;
}

interface ConnectorSetResponse {
  redirect_url: string | null;
  connection_id: string | null;
  already_authorized: boolean;
  error?: "different_user";
  error_message?: string;
  other_user_email?: string;
}

interface ConnectorOAuthStatusResponse {
  status: "ACTIVE" | "FAILED" | "PENDING";
}

interface ConnectorRemoveResponse {
  status: "removed";
  integration_type: string;
}

interface StripeInstallResponse {
  already_installed: boolean;
  claim_url: string | null;
}

interface StripeStatusResponse {
  stripe_mode: "sandbox" | "live" | null;
  sandbox_claim_url?: string | null;
}

interface StripeRemoveResponse {
  success: boolean;
}

interface CreateAppResponse {
  id: string;
  name: string;
}

interface ListProjectsResponse {
  id: string;
  name: string;
  user_description?: string | null;
  is_managed_source_code?: boolean;
}

interface ErrorResponse {
  status: number;
  body?: unknown;
}

// ─── MOCK CLASS ──────────────────────────────────────────────

export class Base44APIMock {
  private handlers: RequestHandler[] = [];

  constructor(readonly appId: string) {}

  // ─── AUTH ENDPOINTS ────────────────────────────────────────

  mockDeviceCode(response: DeviceCodeResponse): this {
    this.handlers.push(
      http.post(`${BASE_URL}/oauth/device/code`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockToken(response: TokenResponse): this {
    this.handlers.push(
      http.post(`${BASE_URL}/oauth/token`, () => HttpResponse.json(response)),
    );
    return this;
  }

  mockUserInfo(response: UserInfoResponse): this {
    this.handlers.push(
      http.get(`${BASE_URL}/oauth/userinfo`, () => HttpResponse.json(response)),
    );
    return this;
  }

  // ─── APP-SCOPED ENDPOINTS ──────────────────────────────────

  mockEntitiesPush(response: EntitiesPushResponse): this {
    this.handlers.push(
      http.put(`${BASE_URL}/api/apps/${this.appId}/entity-schemas`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockFunctionsPush(response: FunctionsPushResponse): this {
    this.handlers.push(
      http.put(`${BASE_URL}/api/apps/${this.appId}/backend-functions`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockSiteDeploy(response: SiteDeployResponse): this {
    this.handlers.push(
      http.post(`${BASE_URL}/api/apps/${this.appId}/deploy-dist`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockSiteUrl(response: SiteUrlResponse): this {
    this.handlers.push(
      http.get(
        `${BASE_URL}/api/apps/platform/${this.appId}/published-url`,
        () => HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockAgentsPush(response: AgentsPushResponse): this {
    this.handlers.push(
      http.put(`${BASE_URL}/api/apps/${this.appId}/agent-configs`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockAgentsFetch(response: AgentsFetchResponse): this {
    this.handlers.push(
      http.get(`${BASE_URL}/api/apps/${this.appId}/agent-configs`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  // ─── CONNECTOR ENDPOINTS ──────────────────────────────────

  mockConnectorsList(response: ConnectorsListResponse): this {
    this.handlers.push(
      http.get(`${BASE_URL}/api/apps/${this.appId}/external-auth/list`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockConnectorSet(response: ConnectorSetResponse): this {
    this.handlers.push(
      http.put(
        `${BASE_URL}/api/apps/${this.appId}/external-auth/integrations/:type`,
        () =>
          HttpResponse.json({
            error: null,
            error_message: null,
            other_user_email: null,
            ...response,
          }),
      ),
    );
    return this;
  }

  mockConnectorOAuthStatus(response: ConnectorOAuthStatusResponse): this {
    this.handlers.push(
      http.get(`${BASE_URL}/api/apps/${this.appId}/external-auth/status`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockConnectorRemove(response: ConnectorRemoveResponse): this {
    this.handlers.push(
      http.delete(
        `${BASE_URL}/api/apps/${this.appId}/external-auth/integrations/:type/remove`,
        () => HttpResponse.json(response),
      ),
    );
    return this;
  }

  // ─── STRIPE ENDPOINTS ─────────────────────────────────────

  mockStripeInstall(response: StripeInstallResponse): this {
    this.handlers.push(
      http.post(
        `${BASE_URL}/api/apps/${this.appId}/payments/stripe/install`,
        () => HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockStripeStatus(response: StripeStatusResponse): this {
    this.handlers.push(
      http.get(
        `${BASE_URL}/api/apps/${this.appId}/payments/stripe/status`,
        () => HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockStripeRemove(response: StripeRemoveResponse): this {
    this.handlers.push(
      http.delete(`${BASE_URL}/api/apps/${this.appId}/payments/stripe`, () =>
        HttpResponse.json(response),
      ),
    );
    return this;
  }

  mockStripeInstallError(error: ErrorResponse): this {
    return this.mockError(
      "post",
      `/api/apps/${this.appId}/payments/stripe/install`,
      error,
    );
  }

  mockStripeStatusError(error: ErrorResponse): this {
    return this.mockError(
      "get",
      `/api/apps/${this.appId}/payments/stripe/status`,
      error,
    );
  }

  mockStripeRemoveError(error: ErrorResponse): this {
    return this.mockError(
      "delete",
      `/api/apps/${this.appId}/payments/stripe`,
      error,
    );
  }

  // ─── GENERAL ENDPOINTS ─────────────────────────────────────

  mockCreateApp(response: CreateAppResponse): this {
    this.handlers.push(
      http.post(`${BASE_URL}/api/apps`, () => HttpResponse.json(response)),
    );
    return this;
  }

  mockListProjects(response: ListProjectsResponse[]): this {
    this.handlers.push(
      http.get(`${BASE_URL}/api/apps`, () => HttpResponse.json(response)),
    );
    return this;
  }

  mockProjectEject(tarContent: Uint8Array = new Uint8Array()): this {
    this.handlers.push(
      http.get(
        `${BASE_URL}/api/apps/${this.appId}/eject`,
        () =>
          new HttpResponse(tarContent, {
            headers: { "Content-Type": "application/gzip" },
          }),
      ),
    );
    return this;
  }

  // ─── ERROR RESPONSES ────────────────────────────────────────

  mockError(
    method: "get" | "post" | "put" | "delete",
    path: string,
    error: ErrorResponse,
  ): this {
    const url = path.startsWith("/")
      ? `${BASE_URL}${path}`
      : `${BASE_URL}/${path}`;
    this.handlers.push(
      http[method](url, () =>
        HttpResponse.json(error.body ?? { error: "Error" }, {
          status: error.status,
        }),
      ),
    );
    return this;
  }

  mockEntitiesPushError(error: ErrorResponse): this {
    return this.mockError(
      "put",
      `/api/apps/${this.appId}/entity-schemas`,
      error,
    );
  }

  mockFunctionsPushError(error: ErrorResponse): this {
    return this.mockError(
      "put",
      `/api/apps/${this.appId}/backend-functions`,
      error,
    );
  }

  mockSiteDeployError(error: ErrorResponse): this {
    return this.mockError("post", `/api/apps/${this.appId}/deploy-dist`, error);
  }

  mockSiteUrlError(error: ErrorResponse): this {
    return this.mockError(
      "get",
      `/api/apps/platform/${this.appId}/published-url`,
      error,
    );
  }

  mockAgentsPushError(error: ErrorResponse): this {
    return this.mockError(
      "put",
      `/api/apps/${this.appId}/agent-configs`,
      error,
    );
  }

  mockAgentsFetchError(error: ErrorResponse): this {
    return this.mockError(
      "get",
      `/api/apps/${this.appId}/agent-configs`,
      error,
    );
  }

  mockTokenError(error: ErrorResponse): this {
    return this.mockError("post", "/oauth/token", error);
  }

  mockUserInfoError(error: ErrorResponse): this {
    return this.mockError("get", "/oauth/userinfo", error);
  }

  mockConnectorsListError(error: ErrorResponse): this {
    return this.mockError(
      "get",
      `/api/apps/${this.appId}/external-auth/list`,
      error,
    );
  }

  mockConnectorSetError(error: ErrorResponse): this {
    return this.mockError(
      "put",
      `/api/apps/${this.appId}/external-auth/integrations/:type`,
      error,
    );
  }

  // ─── INTERNAL ──────────────────────────────────────────────

  apply(): void {
    if (this.handlers.length > 0) {
      mswServer.use(...this.handlers);
    }
  }
}
