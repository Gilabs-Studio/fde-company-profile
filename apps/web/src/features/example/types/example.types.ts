export interface ExampleItem {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateExampleItemInput {
  name: string;
  description?: string;
}
