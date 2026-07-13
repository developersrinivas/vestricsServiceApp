import Config from 'react-native-config';

const normalizeBaseUrl = (value) =>
  (value || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\/+$/, '');

const BASE = normalizeBaseUrl(Config.API_BASE_URL || Config.PROD || Config.API_URL);
const TEST_BASE = normalizeBaseUrl(Config.API_BASE_URL) || BASE;

const buildUrl = (path, useTestBase = false) => {
  const root = useTestBase ? TEST_BASE : BASE;
  return `${root}${path}`;
};

/**
 * Helper function to log API traffic in detail
 * Clones the response so it doesn't interfere with the main data flow
 */
const logTraffic = async (name, url, options, response) => {
  console.log(`%c >>> API REQ: ${name} <<<`, 'color: #ff9f43; font-weight: bold;');
  console.log(`URL: ${url}`);
  if (options?.body && typeof options.body === 'string') {
    try {
      console.log('Payload:', JSON.parse(options.body));
    } catch (e) {
      console.log('Payload (raw):', options.body);
    }
  } else if (options?.body && typeof options.body === 'object') {
    // Check if it's FormData (common in React Native)
    if (options.body._parts) {
      const formDataObj = {};
      options.body._parts.forEach(([key, value]) => {
        formDataObj[key] = value;
      });
      console.log('Payload [FormData]:', formDataObj);
    } else {
      console.log('Payload [Object]:', options.body);
    }
  }

  if (response) {
    const clonedRes = response.clone();
    try {
      const data = await clonedRes.json();
      console.log(`%c <<< API RES: ${name} [${response.status}] <<<`, 'color: #00d2d3; font-weight: bold;');
      console.log('Data:', data);
    } catch (e) {
      console.log('Response is not JSON or is empty');
    }
  }
  console.log('---------------------------------------');
};

/* ===== Invoices ===== */
export const getInvoicesAgainstServiceCalls = async (callID) => {
  const url = buildUrl(`/api/value/GetInvoicesagainstservicecalls?callID=${encodeURIComponent(callID)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Invoices', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getInvoicesAgainstServiceCalls error:', error);
    throw error;
  }
};

/* ===== Items / Tickets ===== */
export const getItems = async (pageNumber, pageSize, searchText) => {
  let url = buildUrl('/api/values/GetItems');
  const params = [];
  if (pageNumber) params.push(`pageNumber=${encodeURIComponent(pageNumber)}`);
  if (pageSize) params.push(`pageSize=${encodeURIComponent(pageSize)}`);
  if (searchText) params.push(`searchText=${encodeURIComponent(searchText)}`);

  if (params.length > 0) {
    url += `?${params.join('&')}`;
  }
  try {
    const res = await fetch(url);
    await logTraffic('Get Items', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getItems error:', error);
    throw error;
  }
};

export const updateServiceCallContact = async (body) => {
  const url = buildUrl('/api/values/UpdateServiceCallContact');
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Update Contact', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('updateServiceCallContact error:', error);
    throw error;
  }
};

/* ===== Technician Requests ===== */
export const getTechnicianRequests = async (callID) => {
  const url = buildUrl(`/api/values/GetTechnicianRequests/${encodeURIComponent(callID)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Tech Requests', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getTechnicianRequests error:', error);
    throw error;
  }
};

export const postTechnicianRequests = async (payload) => {
  const url = buildUrl('/api/values/PostTechnicianRequests');
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Post Tech Request', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('postTechnicianRequests error:', error);
    throw error;
  }
};

/* ===== Service Contracts & Orders ===== */
export const getServiceContract = async (callID) => {
  const url = buildUrl(`/api/value/GetServiceContract?callID=${encodeURIComponent(callID)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Contract', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceContract error:', error);
    throw error;
  }
};

export const getServiceContractsDetails = async (technician) => {
  const url = buildUrl(`/api/values/GetServiceContractsDetails/${encodeURIComponent(technician)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Service Contracts Details', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceContractsDetails error:', error);
    throw error;
  }
};

export const getCustomerSalesOrders = async (callID) => {
  const url = buildUrl(`/api/value/GetCustomerSalesOrders?callID=${encodeURIComponent(callID)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Sales Orders', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getCustomerSalesOrders error:', error);
    throw error;
  }
};

/* ===== Resolutions ===== */
export const getServiceCallResolution = async (callID) => {
  const url = buildUrl(`/api/values/GetServiceCallResolution/${encodeURIComponent(callID)}`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Resolution', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceCallResolution error:', error);
    throw error;
  }
};



export const updateServiceCallResolution = async (payload) => {
  const url = buildUrl('/api/values/UpdateServiceCallResolution');
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Update Resolution', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('updateServiceCallResolution error:', error);
    throw error;
  }
};
export const closeServiceCall = async (payload) => {
  // Construct URL with Query Parameters; no body payload
  const callID = payload.callID || '';
  const resolutionRemarks = payload.resolutionRemarks || '';

  let url = buildUrl(`/api/values/CloseServiceCall?callID=${encodeURIComponent(callID)}&resolutionRemarks=${encodeURIComponent(resolutionRemarks)}`);

  if (payload.customer) {
    url += `&customer=${encodeURIComponent(payload.customer)}`;
  }
  if (payload.remarks) {
    url += `&remarks=${encodeURIComponent(payload.remarks)}`;
  }

  const options = {
    method: 'POST'
  };

  try {
    const res = await fetch(url, options);
    await logTraffic('Close Service Call', url, options, res);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    return await res.json();
  } catch (error) {
    console.error('closeServiceCall error:', error);
    throw error;
  }
};

/* ===== Auth ===== */
export const authenticate = async (credentials) => {
  const url = buildUrl('/api/Values/Authenticate/');
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Auth', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('authenticate error:', error);
    throw error;
  }
};

/* ===== File Uploads ===== */
export const uploadServiceCallImage = async (formData) => {
  const url = buildUrl('/api/values/UploadServiceCallImage');
  const options = {
    method: 'POST',
    body: formData,
    // IMPORTANT: Do NOT set Content-Type header for FormData. 
    // The browser/RN will set it automatically with the correct boundary.
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Upload Image', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('uploadServiceCallImage error:', error);
    throw error;
  }
};

export const getServiceCallAttachments = async (callID) => {
  const url = buildUrl(`/api/servicecall/${encodeURIComponent(callID)}/attachments`);
  try {
    const res = await fetch(url);
    await logTraffic('Get Attachments', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceCallAttachments error:', error);
    throw error;
  }
};

/* ===== Generic helpers for existing axios-based code ===== */
export const apiFetchUrl = async (url) => {
  try {
    const res = await fetch(url);
    await logTraffic('Generic GET', url, null, res);
    if (!res.ok) {
        let errorData;
        try { errorData = await res.json(); } catch (e) { throw new Error(`HTTP ${res.status}`); }
        throw new Error(errorData?.Message || errorData?.error || `HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('apiFetchUrl error:', error);
    throw error;
  }
};

export const apiPostUrl = async (url, body, isJson = true) => {
  try {
    const options = isJson
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { method: 'POST', body };
    const res = await fetch(url, options);
    await logTraffic('Generic POST', url, options, res);
    if (!res.ok) {
        let errorData;
        try { errorData = await res.json(); } catch (e) { throw new Error(`HTTP ${res.status}`); }
        throw new Error(errorData?.Message || errorData?.error || `HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('apiPostUrl error:', error);
    throw error;
  }
};

/* ===== AppContext / Other helpers ===== */
export const getCustomers = async (pageNumber = 1, pageSize = 20, searchText = '') => {
  let url = buildUrl(`/api/values/GetCustomers?pageNumber=${pageNumber}&pageSize=${pageSize}`);
  if (searchText) {
    url += `&searchText=${encodeURIComponent(searchText)}`;
  }
  return apiFetchUrl(url);
};
export const getTaxCodes = async () => apiFetchUrl(buildUrl('/api/values/GetTaxCodes'));
export const getWarehouses = async () => apiFetchUrl(buildUrl('/api/values/GetWarehouses'));
export const getSalesEmployees = async (customerCode) => {
  const url = customerCode
    ? buildUrl(`/api/values/GetSalesEmployees?customerCode=${encodeURIComponent(customerCode)}`)
    : buildUrl('/api/values/GetSalesEmployees');
  return apiFetchUrl(url);
};
export const getPaymentTerms = async () => apiFetchUrl(buildUrl('/api/values/GetPaymentTerms'));
export const getPaymentMethods = async () => apiFetchUrl(buildUrl('/api/values/GetPaymentMethods'));
export const getBPProjects = async () => apiFetchUrl(buildUrl('/api/values/GetBPProjects'));
export const getSalesOrderSeries = async () => apiFetchUrl(buildUrl('/api/values/GetSalesOrderSeries'));
export const getCurrencies = async () => apiFetchUrl(buildUrl('/api/values/GetCurrencies'));

export const getServiceCalls = async (technician, filterType, priority, status, fromDate, toDate, pageNumber, pageSize) => {
  let url = buildUrl(`/api/values/GetServiceCalls?technician=${encodeURIComponent(technician)}`);

  // filterType should only be 'due' for the due tab now, handled in HomeScreen
  if (filterType === 'due') {
    url += `&filterType=due`;
  }

  if (priority && priority !== 'All') {
    url += `&priority=${encodeURIComponent(priority)}`;
  }
  if (status && status !== 'All') {
    url += `&status=${encodeURIComponent(status)}`;
  }

  // Helper to format Date to YYYY-MM-DD
  const formatDate = (date) => {
    if (!date) return null;
    if (typeof date === 'string') return date.split('T')[0];
    return date.toISOString().split('T')[0];
  };

  if (fromDate) {
    url += `&fromDate=${encodeURIComponent(formatDate(fromDate))}`;
  }
  if (toDate) {
    url += `&toDate=${encodeURIComponent(formatDate(toDate))}`;
  }
  if (pageNumber) {
    url += `&pageNumber=${encodeURIComponent(pageNumber)}`;
  }
  if (pageSize) {
    url += `&pageSize=${encodeURIComponent(pageSize)}`;
  }
  return apiFetchUrl(url);
};
export const getServiceCallDetails = async (callId) => apiFetchUrl(buildUrl(`/api/values/GetServiceCallDetails/${encodeURIComponent(callId)}`));

export const getTechnicianCheckin = async (callID) => apiFetchUrl(buildUrl(`/api/values/GetTechnicianCheckin?callID=${encodeURIComponent(callID)}`));

export const postTechnicianCheckin = async (payload) => apiPostUrl(buildUrl('/api/values/PostTechnicianCheckinOut'), payload);

export const getContactPersons = async (customerCode) => apiFetchUrl(buildUrl(`/api/values/GetContactPersons?customerCode=${encodeURIComponent(customerCode)}`));
export const getBillToAddresses = async (customerCode) => apiFetchUrl(buildUrl(`/api/values/GetBillToAddresses?customerCode=${encodeURIComponent(customerCode)}`));
export const getShipToAddresses = async (customerCode) => apiFetchUrl(buildUrl(`/api/values/GetShipToAddresses?customerCode=${encodeURIComponent(customerCode)}`));

export const updateServiceCallTimes = async (payload) => apiPostUrl(buildUrl('/api/values/UpdateServiceCallTimes'), payload);

export const createSalesOrder = async (orderPayload) => apiPostUrl(buildUrl('/api/value/CreateSalesOrder'), orderPayload);

export const getInvoiceDetails = async (docEntry) => apiFetchUrl(buildUrl(`/api/value/GetInvoicesagainstservicecalls?InvoiceDocEntry=${encodeURIComponent(docEntry)}`));
export const getSalesOrderDetails = async (docEntry) => apiFetchUrl(buildUrl(`/api/value/GetSalesOrderDetails?SalesorderDocEntry=${encodeURIComponent(docEntry)}`));

export const getPdfPath = async (callID) => {
  const url = buildUrl(`/api/values/GetPDF?CallId=${encodeURIComponent(callID)}`);
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Get PDF Path', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getPdfPath error:', error);
    throw error;
  }
};

/* ===== CC Request Form ===== */
export const getCCFormDefaults = async (empCode) =>
  apiFetchUrl(buildUrl(`/api/values/GetCCForm/${encodeURIComponent(empCode)}`));

export const getCCRequestForm = async (callID) =>
  apiFetchUrl(buildUrl(`/api/values/GetCCRequestForm/${encodeURIComponent(callID)}`));

export const postCCRequestForm = async (payload) =>
  apiPostUrl(buildUrl('/api/values/PostCCForm'), payload);


/* ===== Service Installation Report ===== */
export const getServiceInstallationReport = async (callId) => {
  const url = buildUrl(`/api/values/GetServiceReport?calliD=${encodeURIComponent(callId)}`, true);
  try {
    const res = await fetch(url);
    await logTraffic('Get Service Installation Report', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceInstallationReport error:', error);
    throw error;
  }
};
export const getServiceCallActivities = async (callId) => {
  const url = buildUrl(`/api/values/GetActivities?calliD=${encodeURIComponent(callId)}`, true);
  try {
    const res = await fetch(url);
    await logTraffic('Get Service Call Activities', url, null, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('getServiceCallActivities error:', error);
    throw error;
  }
};

export const updateServiceInstallationReport = async (payload) => {
  const url = buildUrl('/api/values/ServiceReportUpdate', true);
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Update Service Installation Report', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('updateServiceInstallationReport error:', error);
    throw error;
  }
};

export const submitServiceInstallationReport = async (payload) => {
  const url = buildUrl('/api/values/ServiceReportCreate', true);
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
  try {
    const res = await fetch(url, options);
    await logTraffic('Submit Service Installation Report', url, options, res);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('submitServiceInstallationReport error:', error);
    throw error;
  }
};
