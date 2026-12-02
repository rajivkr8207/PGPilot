import axios from "axios";
import { Config } from "../config/config";

export const api = axios.create({
  baseURL: Config.backendUrl,
  timeout: 5000,

});