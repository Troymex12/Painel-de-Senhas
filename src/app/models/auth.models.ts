export interface ServiceAliasResponse {
  data: {
    serviceId: number;
    productId: number;
    alias: string;
  };
}

export interface AuthRequest {
  username: string;
  password: string;
  alias: string;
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
}