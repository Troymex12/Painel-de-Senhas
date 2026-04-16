export interface Department {
  id: number;
  description: string;
}

export interface DepartmentsResponse {
  data: Department[];
}