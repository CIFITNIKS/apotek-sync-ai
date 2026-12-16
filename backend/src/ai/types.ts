export interface AiServiceConfig {
  serviceUrl: string;
  serviceToken: string;
  timeoutMs: number;
}

export interface ChatPayload {
  question: string;
  userId: string;
  userRole: string;
  locale: "id-ID";
}
