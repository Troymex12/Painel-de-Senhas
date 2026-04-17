export interface Ticket {
  ticketCode: string;
  localName: string;
  departmentDescription?: string;
  timestamp?: string;
  callDateTime?: string;
}

export interface CurrentTicketResponse {
  data: Ticket;
}

export interface LatestCallsResponse {
  data: Ticket[];
}

export interface DepartmentInfo {
  id: number;
  description: string;
}

export interface PollingResponse {
  current: Ticket | null;
  latest: Ticket[];
  status: 'success' | 'error';
}