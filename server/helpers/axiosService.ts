import axios from "axios";
import axiosCookieJarSupport from "axios-cookiejar-support";
import {baseUrl} from "../constants/urls";

axiosCookieJarSupport(axios);

axios.defaults.baseURL = baseUrl;
axios.defaults.timeout = 15000;
axios.defaults.headers.common["User-Agent"] =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
axios.defaults.headers.common["Accept"] = "text/html,application/xhtml+xml";
axios.defaults.headers.common["Accept-Language"] = "id-ID,id;q=0.9,en;q=0.8";

// Cache HTML sederhana di memori supaya tidak membebani situs sumber.
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 5 * 60 * 1000);
const cache = new Map<string, { at: number; response: any }>();

const AxiosService = async (url?: string | null): Promise<any> => {
  const _url = url == null ? url : encodeURI(url);
  const key = String(_url ?? "/");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.response;

  const response = await axios.get(_url as string);
  if (response.status === 200) {
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), response: { status: response.status, data: response.data } });
    return response;
  }
  throw response;
};

export default AxiosService;
