import axios from "axios";
import { Config } from "../config/config";

const apiurl = `${Config.backendUrl}/api/v1`;
export const api = axios.create({
  baseURL: apiurl,
  timeout: 5000,
  withCredentials: true,
});