export interface ServiceAliasResponse {
  data: {
    serviceId: number;
    productId: number;
    alias: string;
  };
}

export interface AuthRequest {
  userName: string;
  password: string;
  serviceId: number;
  productId: number;
}

export interface AuthResponse {
  data: {
    token: string;
    refreshToken: string;
    expiryDate: string;
  };
  operationResponse?: {
    operationStatus: boolean;
    statusCode: number;
    statusMessage: string;
  };
}

export interface LoginUserResponse {
  data: {
    token: string;
    refreshToken: string;
    expiryDate: string;
  };
}

export interface AuthConfig {
  painelResultMdApiUrl: string;
  authorizationApiUrl: string;
  useAlternativeLogin: boolean;
}