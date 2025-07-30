export type TClassificationLabelCreateRequestPayload = {
  name: string
  definition: string
  keywords?: string
  status?: boolean
}

export type TClassificationLabelUpdateRequestPayload = {
  id: string
  name: string
  definition: string
  keywords?: string
  status?: boolean
}