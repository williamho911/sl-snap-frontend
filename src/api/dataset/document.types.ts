// Column Mapping Types
export interface AutoMapping {
  source_column: string | null;
  confidence: number;
  match_reason: string;
}

export interface FieldInfo {
  name: string;
  description: string;
  required: boolean;
}

export interface PreviewMappingRequest {
  s3_key: string;
  preview_rows?: number;
  document_id: string;
}

export interface PreviewMappingResponse {
  success: boolean;
  file_info: {
    filename: string;
    total_rows: number;
    total_columns: number;
    file_size?: number;
  };
  source_columns: string[];
  preview_data: Record<string, any>[];
  auto_mappings: Record<string, AutoMapping>;
  required_fields: FieldInfo[];
  optional_fields: FieldInfo[];
  validation_warnings: string[];
}

export interface ValidationResult {
  is_valid: boolean;
  required_fields_mapped: string[];
  missing_required: string[];
  warnings: string[];
}

export interface ConfirmMappingRequest {
  document_id: string;
  s3_key: string;
  filename?: string;
  column_mapping: Record<string, string | null>;
}

export interface ConfirmMappingResponse {
  success: boolean;
  validation: ValidationResult;
  mapping_id?: string;
  can_proceed_to_classifier: boolean;
  message: string;
}

export interface GetMappingResponse {
  success: boolean;
  mapping?: {
    id: string;
    document_id: string;
    s3_key: string;
    column_mapping: Record<string, string | null>;
    filename?: string;
    total_rows?: number;
    total_columns?: number;
    is_confirmed: boolean;
    created_at: string;
    updated_at?: string;
  };
  message: string;
}

export interface FieldInfoResponse {
  required_fields: FieldInfo[];
  optional_fields: FieldInfo[];
}

export interface InvalidRecord {
  id: string;
  row_number: number | null;
  uid: string | null;
  original_post_title: string | null;
  comment_message: string | null;
  commenter_name: string | null;
  comment_date: string | null;
  brand_name: string[] | null;
  country: string | null;
  error_message: string;
  created_at: string | null;
}

export interface InvalidRecordsResponse {
  success: boolean;
  dataset_name: string;
  dataset_id: string;
  records: InvalidRecord[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}
