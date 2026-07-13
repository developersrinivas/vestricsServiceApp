import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CCRequestForm from '../src/screens/CCRequestForm';
import * as APIs from '../src/api/APIs';
import AppContext from '../src/Context/AppContext';
import { AlertProvider } from '../src/Context/AlertContext';

// Mock the APIs
jest.mock('../src/api/APIs', () => ({
  getCCFormDefaults: jest.fn(),
  getCCRequestForm: jest.fn(),
  postCCRequestForm: jest.fn(),
}));

// Mock navigation
const mockGoBack = jest.fn();
const mockNavigation = {
  goBack: mockGoBack,
};

const mockRoute = {
  params: { CallID: '123' },
};

// Mock async storage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(JSON.stringify({ EmpCode: 'T086' })),
}));

const mockSingleCallData = {
  CallID: '123',
  ItemName: 'Test Instrument',
  ItemCode: 'TI-001',
  BPShipAddr: 'Test Address',
  CustomerName: 'Test Customer',
};

const mockDefaultsResponse = {
  Status: 'Success',
  Header: { EmpCode: 'T086' },
  Lines: [
    { Standard: 'Standard 1', FilterCertifiedValue: '10', Tolerance: '1' },
    { Standard: 'Standard 2', FilterCertifiedValue: '20', Tolerance: '2' },
  ],
};

const renderComponent = () =>
  render(
    <AppContext.Provider value={{ singleCallData: mockSingleCallData }}>
      <AlertProvider>
        <CCRequestForm navigation={mockNavigation} route={mockRoute} />
      </AlertProvider>
    </AppContext.Provider>
  );

describe('CCRequestForm', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    APIs.getCCRequestForm.mockRejectedValue(new Error('No existing form')); // Assume no existing form by default
  });

  test('renders the form with default values', async () => {
    APIs.getCCFormDefaults.mockResolvedValue(mockDefaultsResponse);

    const { getByText, getByPlaceholderText } = renderComponent();

    await waitFor(() => {
      expect(getByText('CC Request Form')).toBeTruthy();
      expect(getByText('Call ID: 123')).toBeTruthy();
      expect(getByPlaceholderText('Enter Instrument Model')).toHaveProp('value', 'Test Instrument');
    });
  });

  test('dropdown selection auto-fills other fields', async () => {
    APIs.getCCFormDefaults.mockResolvedValue(mockDefaultsResponse);
    const { getByText, getAllByText } = renderComponent();

    await waitFor(() => {
      // Open the dropdown
      fireEvent.press(getByText('Select a Standard'));
    });

    // The searchable dropdown renders a modal, so we need to wait for it to appear
    await waitFor(() => {
      // Select an item from the dropdown
      fireEvent.press(getByText('Standard 2'));
    });
    
    // The modal should close and the values should be updated
    await waitFor(() => {
      // Check if the values are auto-populated
      expect(getAllByText('20')[0]).toBeTruthy(); // Filter Certified Value
      expect(getAllByText('2')[0]).toBeTruthy(); // Tolerance
    });
  });

  test('"Add Row" button adds a new row', async () => {
    APIs.getCCFormDefaults.mockResolvedValue(mockDefaultsResponse);
    const { getByText, getAllByText } = renderComponent();

    await waitFor(() => {
      // Initially there are 2 lines from the mock response
      expect(getAllByText(/Line \d/)).toHaveLength(2);
    });

    fireEvent.press(getByText('Add Row'));

    await waitFor(() => {
      // After adding a row, there should be 3 lines
      expect(getAllByText(/Line \d/)).toHaveLength(3);
    });
  });

  test('form submission with valid data', async () => {
    APIs.getCCFormDefaults.mockResolvedValue(mockDefaultsResponse);
    APIs.postCCRequestForm.mockResolvedValue({ Status: 'Success', Message: 'Success' });
    const { getByText } = renderComponent();

    await waitFor(() => {
      expect(getByText('Submit CC Request')).toBeTruthy();
    });

    fireEvent.press(getByText('Submit CC Request'));

    await waitFor(() => {
      expect(APIs.postCCRequestForm).toHaveBeenCalledTimes(1);
      expect(APIs.postCCRequestForm).toHaveBeenCalledWith(expect.objectContaining({
        CallID: '123',
        Lines: expect.any(Array),
      }));
    });
  });
});
