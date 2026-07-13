import React, { createContext, useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import Config from 'react-native-config';
import {
  apiFetchUrl,
  apiPostUrl,
  getServiceCalls,
  getServiceCallDetails,
  updateServiceCallTimes,
  createSalesOrder,
  getPdfPath,
} from '../api/APIs';

import { useAlert } from './AlertContext';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const { showAlert } = useAlert();
  // --- Core States ---
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ticketData, setTicketData] = useState([]);
  const [singleCallData, setSingleCallData] = useState(null);
  const [callId, setCallId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [hasMoreTickets, setHasMoreTickets] = useState(true);
  const [hasMoreItems, setHasMoreItems] = useState(true);

  // --- Sales Order Master Data States ---
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [taxCodes, setTaxCodes] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [salesEmployees, setSalesEmployees] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [projects, setProjects] = useState([]);
  const [seriesData, setSeriesData] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [shipToData, setShipToData] = useState([]);
  const [billToData, setBillToData] = useState([]);
  const [contactPersons, setContactPersons] = useState([]);

  // Service Report Signature State
  const [reportSignatures, setReportSignatures] = useState({
    engineer: null,
    customer: null,
  });

  // FIX: orderData state is now managed here in the context provider
  const [orderData, setOrderData] = useState({
    series: null,
    customer: null,
    contactPerson: null,
    currency: null,
    salesEmployee: null,
    postingDate: new Date(),
    deliveryDate: new Date(),
    documentDate: new Date(),
    remarks: '',
    customerRefNo: '',
    items: [],
    rounding: 0,
    shipTo: null,
    billTo: null,
    paymentTerm: null,
    paymentMethod: null,
    project: null,
  });

  const api_base_url = Config.API_BASE_URL;

  // --- Generic Data Fetching Helper ---
  // MODIFIED: Updated to handle errors silently on UI and treat empty success as info.
  const fetchData = useCallback(async (url, setter, mapper = data => data) => {
    try {
      console.log(`Fetching from: ${url}`);
      const response = await apiFetchUrl(url);

      if (response.Status === 'Success') {
        const rawData = response.Data;

        // CASE 1: Success with Data
        if (Array.isArray(rawData) && rawData.length > 0) {
          const mappedData = rawData.map(mapper);
          setter(mappedData);
          console.log(`Successfully fetched ${mappedData.length} items from ${url}`);
        }
        // CASE 2: Success but Empty (No Data)
        else {
          // Do NOT set error. Just set empty array.
          // Log strictly as info/warn for debugging, but UI remains clean (empty dropdown).
          console.log(`API Success but 0 items returned from ${url}. (No requests/tickets found)`);
          setter([]);
        }

      } else {
        // CASE 3: API returned 'Error' or 'Failure' status
        // Log to console, but do NOT update 'error' state for UI
        const errorMessage = response.Message || 'Failed to fetch data';
        console.error(`API Error (Silenced for UI) for ${url}:`, errorMessage);
        // Ensure data is empty so dropdown remains blank/disabled
        setter([]);
      }

    } catch (err) {
      // CASE 4: Network/Exception
      // Log to console, but do NOT update 'error' state for UI
      console.error(`Network/Request Error (Silenced for UI) for ${url}:`, err);
      setter([]);
    }
  }, []);

  // --- API Call Functions ---
  const fetchCustomers = useCallback(
    () =>
      fetchData(
        `${api_base_url}/VestricsServiceApp/api/values/GetCustomers`,
        setCustomers,
        item => ({
          id: item.CardCode,
          name: item.CardName,
          Currency: item.Currency,
          PaymentTermsCode: item.GroupNum,
          PaymentMethodCode: item.PayMethCod,
          ShipToDefault: item.ShipToDefault,
          BilltoDefault: item.BilltoDefault,
          ContactPerson: item.ContactPerson,
          ...item,
        }),
      ),
    [fetchData, api_base_url],
  );

  const fetchItems = useCallback(
    async (pageNumber = 1, pageSize = 50, searchText = '') => {
      let url = `${api_base_url}/VestricsServiceApp/api/values/GetItems`;
      const params = [];
      params.push(`pageNumber=${encodeURIComponent(pageNumber)}`);
      params.push(`pageSize=${encodeURIComponent(pageSize)}`);
      if (searchText) params.push(`searchText=${encodeURIComponent(searchText)}`);

      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      try {
        console.log(`Fetching items from: ${url}`);
        const response = await apiFetchUrl(url);

        if (response.Status === 'Success') {
          const rawData = response.Data || [];
          const mappedData = rawData.map(item => ({
            id: item.ItemCode,
            name: item.ItemName,
            unitPrice: item.Price || 0,
            ...item,
          }));

          if (pageNumber === 1) {
            setItems(mappedData);
          } else {
            setItems(prev => [...prev, ...mappedData]);
          }

          if (mappedData.length < pageSize) {
            setHasMoreItems(false);
          } else {
            setHasMoreItems(true);
          }
        } else {
          console.error('API Error fetching items:', response.Message);
          if (pageNumber === 1) setItems([]);
          setHasMoreItems(false);
        }
      } catch (err) {
        console.error('Network Error fetching items:', err);
        if (pageNumber === 1) setItems([]);
        setHasMoreItems(false);
      }
    },
    [api_base_url],
  );

  // const fetchTaxCodes = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetTaxCodes`,
  //       setTaxCodes,
  //       item => ({
  //         id: item.Code,
  //         name: item.Name,
  //         rate: item.Rate || 0,
  //         ...item,
  //       }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchWarehouses = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetWarehouses`,
  //       setWarehouses,
  //       item => ({ id: item.WhsCode, name: item.WhsName, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchSalesEmployees = useCallback(
  //   customerCode => {
  //     // Start with the base URL.
  //     let url = `${api_base_url}/VestricsServiceApp/api/values/GetSalesEmployees`;

  //     // If a customerCode is provided, correctly append it as a query parameter.
  //     if (customerCode) {
  //       url += `?customerCode=${customerCode}`;
  //     }

  //     // Call the generic fetchData function with the correctly constructed URL.
  //     fetchData(
  //       url,
  //       setSalesEmployees,
  //       // Map the response items to a consistent format.
  //       item => ({ id: item.SlpCode, name: item.SlpName, ...item }),
  //     );
  //   },
  //   [fetchData, api_base_url], // Dependencies for useCallback
  // );

  // const fetchPaymentTerms = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetPaymentTerms`,
  //       setPaymentTerms,
  //       item => ({ id: item.GroupNum, name: item.PymntGroup, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchPaymentMethods = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetPaymentMethods`,
  //       setPaymentMethods,
  //       item => ({ id: item.PayMethCod, name: item.Descript, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchBPProjects = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetBPProjects`,
  //       setProjects,
  //       item => ({ id: item.PrjCode, name: item.PrjName, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchSalesOrderSeries = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetSalesOrderSeries`,
  //       setSeriesData,
  //       item => ({ id: item.Series, name: item.SeriesName, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  // const fetchCurrencies = useCallback(
  //   () =>
  //     fetchData(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetCurrencies`,
  //       setCurrencies,
  //       item => ({ id: item.CurrCode, name: item.CurrName, ...item }),
  //     ),
  //   [fetchData, api_base_url],
  // );

  const fetchTicketData = useCallback(
    async (techId, filterType, priority, status, fromDate, toDate, pageNumber = 1, pageSize = 50) => {
      setIsLoading(true); // Always set to true so loaders can show
      if (pageNumber === 1) {
        setTicketData([]); // Clear previous data only on initial load
      }
      setError(null);
      console.log('Fetching ticket data:', { techId, filterType, priority, status, fromDate, toDate, pageNumber, pageSize });

      try {
        const response = await getServiceCalls(techId, filterType, priority, status, fromDate, toDate, pageNumber, pageSize);

        if (response && response.Status === 'Success') {
          const data = response.Data || [];
          const pagination = response.Pagination;

          if (pageNumber === 1) {
            setTicketData(data);
          } else {
            setTicketData(prev => [...prev, ...data]);
          }

          // Use HasNextPage from response if available, otherwise fallback to length-based check
          const hasMore = pagination ? pagination.HasNextPage : (data.length >= pageSize);
          setHasMoreTickets(hasMore);
        } else {
          throw new Error(response?.Message || 'Failed to fetch tickets');
        }
      } catch (err) {
        const errorMessage = err?.message || 'Failed to fetch ticket data. Please check your internet connection.';
        if (pageNumber === 1) {
          setError(errorMessage);
          setTicketData([]);
        }
        setHasMoreTickets(false);
      } finally {
        setIsLoading(false);
      }
    },
    [api_base_url],
  );

  const fetchSingleCallData = useCallback(
    async callId => {
      if (!callId) return;
      setIsLoading(true);
      setError(null);
      try {
        const response = await getServiceCallDetails(callId);
        if (response.Status === 'Error') {
          const backendError =
            response.Message ||
            'An unknown error occurred while retrieving service call details.';
          const detailedError = response.Error ? `\n${response.Error}` : '';
          setError(`${backendError}${detailedError}`);
          setSingleCallData({});
        } else {
          setSingleCallData(response.Data || {});
        }
      } catch (err) {
        const errorMessage =
          'Failed to fetch call details. Please check your internet connection.';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [api_base_url],
  );

  // --- Dynamic Fetch Functions ---
  const dynamicFetcher = useCallback(async (url, errorMessage) => {
    try {
      const response = await apiFetchUrl(url);
      if (response.Status === 'Success' && response.Data) {
        return response.Data;
      }
      console.error(errorMessage, response.Message || 'No data returned');
      showAlert('Error', errorMessage);
      return [];
    } catch (err) {
      console.error(errorMessage, err);
      setError(errorMessage);
      showAlert('Error', errorMessage);
      return [];
    }
  }, [showAlert]);

  const fetchContactPersonsForCustomer = useCallback(
    async customerCode => {
      if (!customerCode) return [];
      const results = await dynamicFetcher(
        `${api_base_url}/VestricsServiceApp/api/values/GetContactPersons?customerCode=${customerCode}`,
        'Could not load contact persons.',
      );
      const mappedResults = results.map(item => ({
        id: item.CntctCode,
        name: item.Name,
        ...item,
      }));
      setContactPersons(mappedResults);
      return mappedResults;
    },
    [api_base_url, dynamicFetcher],
  );

  // const fetchBillToAddresses = useCallback(
  //   async customerCode => {
  //     if (!customerCode) return [];
  //     const results = await dynamicFetcher(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetBillToAddresses?customerCode=${customerCode}`,
  //       'Could not load billing addresses.',
  //     );
  //     const mappedResults = results.map(item => ({
  //       id: item.Address,
  //       name: item.Address,
  //       ...item,
  //     }));
  //     setBillToData(mappedResults);
  //     return mappedResults;
  //   },
  //   [api_base_url, dynamicFetcher],
  // );

  // const fetchShipToAddresses = useCallback(
  //   async customerCode => {
  //     if (!customerCode) return [];
  //     const results = await dynamicFetcher(
  //       `${api_base_url}/VestricsServiceApp/api/values/GetShipToAddresses?customerCode=${customerCode}`,
  //       'Could not load shipping addresses.',
  //     );
  //     const mappedResults = results.map(item => ({
  //       id: item.Address,
  //       name: item.Address,
  //       ...item,
  //     }));
  //     console.log('ShipTo Addresses:', mappedResults);
  //     setShipToData(mappedResults);
  //     return mappedResults;
  //   },
  //   [api_base_url, dynamicFetcher],
  // );

  const UpdateServiceCallTimes = useCallback(async serviceCallData => {
    console.log('UpdateServiceCallTimes called with data:', serviceCallData);

    if (!serviceCallData) {
      console.error(
        'UpdateServiceCallTimes was called without serviceCallData.',
      );
      return;
    }

    console.log('Updating service call times with data:', serviceCallData);

    try {
      const results = await updateServiceCallTimes(serviceCallData);
      console.log('API Response from UpdateServiceCallTimes:', results);
      return results;
    } catch (error) {
      console.error('API Error in UpdateServiceCallTimes:', error);
      throw error;
    }
  }, []);

  // --- POST Function ---
  const postSalesOrder = useCallback(
    async orderPayload => {
      const url = `${api_base_url}/VestricsServiceApp/api/value/CreateSalesOrder`;
      try {
        console.log('Submitting Sales Order:', JSON.stringify(orderPayload, null, 2));
        const response = await createSalesOrder(orderPayload);
        if (response && response.Status === 'Success') {
          return { success: true, message: response.Message, data: response.Data };
        } else {
          return { success: false, message: response.Message || 'An unknown API error occurred.' };
        }
      } catch (err) {
        console.error('Error posting sales order:', err);
        const message = err?.message || 'Submission failed';
        return { success: false, message: `Submission failed: ${message}` };
      }
    },
    [api_base_url],
  );

  useEffect(() => {
    const fetchAllData = async () => {
      setIsLoading(true);

      try {
        await Promise.allSettled([
          // fetchCustomers(),
          // fetchItems(1, 50),
          // fetchTaxCodes(),
          // fetchWarehouses(),
          // fetchSalesEmployees(),
          // fetchPaymentTerms(),
          // fetchPaymentMethods(),
          // fetchBPProjects(),
          // fetchSalesOrderSeries(),
          // fetchCurrencies(),
        ]);
      } catch (err) {
        console.error('Error in initial master data fetch:', err);
        setError(
          'Failed to fetch initial data. Please check your internet connection.',
        );
      } finally {
        setIsLoading(false);
      }
    };

    // Run only once when app opens
    fetchAllData();
  }, []); // ✅ empty deps means run only once

  // --- Signature Management Functions ---
  const normalizeSignaturePayload = useCallback(signaturePayload => {
    if (!signaturePayload) return null;

    if (typeof signaturePayload === 'string') {
      return {
        uri: signaturePayload,
        orientation: 'portrait',
        rotation: 0,
      };
    }

    return {
      uri: signaturePayload.uri || null,
      orientation: signaturePayload.orientation || 'portrait',
      rotation: signaturePayload.rotation || 0,
    };
  }, []);

  const updateReportSignature = useCallback((typeOrPayload, maybePayload) => {
    const hasExplicitType = typeof typeOrPayload === 'string' && maybePayload !== undefined;
    const signatureType = hasExplicitType ? typeOrPayload : 'customer';
    const signaturePayload = hasExplicitType ? maybePayload : typeOrPayload;
    const normalizedSignature = normalizeSignaturePayload(signaturePayload);

    setReportSignatures(prev => ({
      ...prev,
      [signatureType]: normalizedSignature,
    }));
  }, [normalizeSignaturePayload]);

  const clearReportSignature = useCallback(signatureType => {
    if (!signatureType) {
      setReportSignatures({
        engineer: null,
        customer: null,
      });
      return;
    }

    setReportSignatures(prev => ({
      ...prev,
      [signatureType]: null,
    }));
  }, []);

  const value = {
    isLoading,
    setIsLoading,
    error,
    ticketData,
    singleCallData,
    setCallId,
    fetchSingleCallData,
    isEditing,
    setIsEditing,
    customers,
    items,
    taxCodes,
    warehouses,
    salesEmployees,
    paymentTerms,
    paymentMethods,
    projects,
    seriesData,
    currencies,
    fetchContactPersonsForCustomer,
    // fetchBillToAddresses,
    // fetchShipToAddresses,
    postSalesOrder,
    shipToData,
    billToData,
    contactPersons,
    // Provide orderData and its setter function to the rest of the app
    orderData,
    fetchTicketData,
    fetchItems,
    hasMoreTickets,
    hasMoreItems,
    UpdateServiceCallTimes,
    getPdfPath,
    clearError: useCallback(() => setError(null), []),
    // Signature management
    reportSignature: reportSignatures.customer,
    reportSignatures,
    updateReportSignature,
    clearReportSignature,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContext;
