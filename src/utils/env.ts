export const getEnvValue = (key: string): string => {
  return window?.Cypress ? window?.Cypress?.env(key) : import.meta.env[key]
}

// export const apiURL = (path = "") => {
//   return new URL(path, getEnvValue("VITE_API_URL"));
// };

// export const apiURL = (path = "") => {
//   return new URL(path, "https://app.com/api/v1/");
// };

export const apiURL = (path = '') => {
  return new URL(path, getEnvValue('VITE_API_URL'))
}

export const classifierApiURL = (path = '') => {
  return new URL(path, getEnvValue('VITE_CLASSIFIER_API_URL') || 'http://localhost:8000')
}

// export const isProduction = !window?.Cypress && import.meta.env.MODE === "production";
// export const isDevelopment = !window?.Cypress && import.meta.env.MODE === "development";
