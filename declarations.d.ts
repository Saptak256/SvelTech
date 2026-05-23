// supabase-js provides its own types; remove firebase typings since Firebase is replaced by Supabase

declare namespace NodeJS {
  interface ProcessEnv {
    API_KEY?: string;
    CLOUDINARY_CLOUD_NAME?: string;
    CLOUDINARY_UPLOAD_PRESET?: string;
    SUPABASE_URL?: string;
    SUPABASE_ANON_KEY?: string;
    VITE_SUPABASE_URL?: string;
    VITE_SUPABASE_ANON_KEY?: string;
    [key: string]: string | undefined;
  }
}
