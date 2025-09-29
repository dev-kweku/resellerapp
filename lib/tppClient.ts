import axios, { AxiosInstance } from 'axios';

export interface TPPConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  retailer: string;
  mock: boolean;
}

export interface AirtimeRequest {
  amount: number;
  recipient: string;
  network: string;
  reference: string; // maps to trxn
}

export interface DataBundleRequest {
  recipient: string;
  bundleCode: string; // maps to data_code
  network: string;
  reference: string; // maps to trxn
}

export interface TPPResponse {
  status: string; // descriptive
  statusCode: string; // '00' | '09' | '02' | '06'
  message: string;
  data?: any;
  reference?: string;
  transactionId?: string;
}

// Simple in-memory cache for bundle lists
const bundleCache: Record<string, { expiresAt: number; data: any }> = {};
const BUNDLE_TTL_MS = 60 * 60 * 1000; // 1 hour

export class TPPClient {
  private client: AxiosInstance;
  private config: TPPConfig;

  constructor(config: TPPConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        ApiKey: config.apiKey,
        ApiSecret: config.apiSecret,
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config) => {
        // Log only method and path
        console.log(`TPP Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('TPP Request Error:', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        console.log(`TPP Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('TPP Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  // Fetch bundle list directly from TPP; cache per network with TTL
  async getDataBundleList(network?: string): Promise<TPPResponse> {
    if (this.config.mock) {
      return {
        status: 'success',
        statusCode: '00',
        message: 'Mock bundle list',
        data: [],
      };
    }

    const key = (network || 'ALL').toUpperCase();
    const now = Date.now();
    const cached = bundleCache[key];
    if (cached && cached.expiresAt > now) {
      return {
        status: 'success',
        statusCode: '00',
        message: 'Bundles from cache',
        data: cached.data,
      };
    }

    const params: any = {};
    if (network) params.network = network.toUpperCase();

    const resp = await this.client.get('/TopUpApi/dataBundleList', { params });
    // Cache
    bundleCache[key] = { expiresAt: now + BUNDLE_TTL_MS, data: resp.data };

    return {
      status: 'success',
      statusCode: '00',
      message: 'Bundles retrieved successfully',
      data: resp.data,
    };
  }

  async purchaseAirtime(request: AirtimeRequest): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'success', statusCode: '00', message: 'Mock airtime', data: {} };
    }

    const params = {
      retailer: this.config.retailer,
      recipient: request.recipient,
      amount: request.amount,
      network: request.network,
      trxn: request.reference,
    };

    const response = await this.client.get('/TopUpApi/airtime', { params });
    return this.normalizeTPPResponse(response.data);
  }

  async purchaseDataBundle(request: DataBundleRequest): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'success', statusCode: '00', message: 'Mock data bundle', data: {} };
    }

    const params = {
      retailer: this.config.retailer,
      recipient: request.recipient,
      data_code: request.bundleCode,
      network: request.network,
      trxn: request.reference,
    };

    const response = await this.client.get('/TopUpApi/dataBundle', { params });
    return this.normalizeTPPResponse(response.data);
  }

  async getTransactionStatus(reference: string): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'success', statusCode: '00', message: 'Mock status', data: {} };
    }

    const params = { trxn: reference };
    const response = await this.client.get('/TopUpApi/transactionStatus', { params });
    return this.normalizeTPPResponse(response.data);
  }

  async getBalance(): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'success', statusCode: '00', message: 'Mock balance', data: { balance: 0 } };
    }

    const response = await this.client.get('/TopUpApi/balance');
    return this.normalizeTPPResponse(response.data);
  }

  async c2b(amount: number, recipient: string, reference: string): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'pending', statusCode: '09', message: 'Mock C2B initiated', data: {} };
    }

    const params = {
      recipient,
      amount,
      trxn: reference,
    };

    const response = await this.client.get('/TopUpApi/c2b', { params });
    return this.normalizeTPPResponse(response.data);
  }

  async b2c(amount: number, recipient: string, reference: string): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'pending', statusCode: '09', message: 'Mock B2C initiated', data: {} };
    }

    const params = {
      recipient,
      amount,
      trxn: reference,
    };

    const response = await this.client.get('/TopUpApi/b2c', { params });
    return this.normalizeTPPResponse(response.data);
  }

  async sms(recipient: string, message: string): Promise<TPPResponse> {
    if (this.config.mock) {
      return { status: 'success', statusCode: '00', message: 'Mock SMS sent', data: {} };
    }

    const params = { recipient, message };
    const response = await this.client.get('/TopUpApi/sms', { params });
    return this.normalizeTPPResponse(response.data);
  }

  private normalizeTPPResponse(raw: any): TPPResponse {
    // Map expected fields; status-code is the source of truth
    return {
      status: raw?.status || 'success',
      statusCode: String(raw?.['status-code'] ?? raw?.statusCode ?? '00'),
      message: raw?.message || 'OK',
      data: raw?.data ?? raw,
      reference: raw?.reference ?? raw?.trxn ?? raw?.transactionId,
      transactionId: raw?.transactionId,
    };
  }

  private handleError(error: any): TPPResponse {
    const response = error.response?.data;
    return {
      status: response?.status || 'error',
      statusCode: String(response?.['status-code'] ?? response?.statusCode ?? '06'),
      message: response?.message || error.message || 'An error occurred',
      data: response,
    };
  }
}

// Singleton instance
let tppClient: TPPClient | null = null;

export function getTPPClient(): TPPClient {
  if (!tppClient) {
    const config: TPPConfig = {
      apiKey: process.env.TPP_API_KEY || process.env.TPP_APIKEY || '',
      apiSecret: process.env.TPP_API_SECRET || process.env.TPP_APISECRET || '',
      baseUrl: process.env.TPP_BASE_URL || process.env.TPP_BASE || 'https://tppgh.myone4all.com/api',
      retailer: process.env.TPP_RETAILER || '',
      mock: (process.env.TPP_MOCK || 'false').toLowerCase() === 'true',
    };

    if (!config.apiKey || !config.apiSecret) {
      throw new Error('TPP API credentials not configured');
    }

    tppClient = new TPPClient(config);
  }

  return tppClient;
}
