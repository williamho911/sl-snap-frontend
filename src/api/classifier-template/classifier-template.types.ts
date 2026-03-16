export interface ClassifierConfig {
  name: string;
  description: string;
}

export interface ClassifierTemplate {
  id: string;
  templateName: string;
  description?: string;
  sentimentConfig: ClassifierConfig[];
  categoryConfig: ClassifierConfig[];
  productConfig: ClassifierConfig[];
  introduction?: string;
  exampleInput?: string;
  exampleOutput?: string;
  priority?: string;
  sentimentPrompt?: string;
  categoryPrompt?: string;
  productPrompt?: string;
  createdByUserId: string;
  isPublic: boolean;
  tenantId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClassifierTemplatePayload {
  templateName: string;
  description?: string;
  sentimentConfig: ClassifierConfig[];
  categoryConfig: ClassifierConfig[];
  productConfig: ClassifierConfig[];
  introduction?: string;
  exampleInput?: string;
  exampleOutput?: string;
  priority?: string;
  isPublic?: boolean;
}

export interface UpdateClassifierTemplatePayload {
  templateName?: string;
  description?: string;
  sentimentConfig?: ClassifierConfig[];
  categoryConfig?: ClassifierConfig[];
  productConfig?: ClassifierConfig[];
  introduction?: string;
  exampleInput?: string;
  exampleOutput?: string;
  priority?: string;
  isPublic?: boolean;
}

export interface GetClassifierTemplateListParams {
  search?: string;
  includePublic?: boolean;
  createdBy?: string;
}

export interface ClassifierTemplateListResponse {
  items: ClassifierTemplate[];
  count: number;
}