import { getAuth } from "@clerk/react-router/server";
import { createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";
import type { LoaderFunctionArgs } from "react-router";

export async function authenticatedApi(args: LoaderFunctionArgs) {
  const { userId, getToken } = await getAuth(args);
  if (!userId) return null;
  const token = await getToken();
  if (!token) return null;
  return createApiClient({ baseUrl: loadWebConfig().API_URL, accessToken: token });
}
