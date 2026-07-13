/**
 * Generates a formatted filename for service call attachments.
 * Format: Sc_<CustomerName>_<TicketId>_<YYYYMMDD_HHMMSS>.<extension>
 * 
 * @param {string} customerName - The name of the customer.
 * @param {string|number} ticketId - The ID of the ticket/service call.
 * @param {string} extension - The file extension (e.g., 'jpg', 'pdf').
 * @returns {string} The formatted filename.
 */
export const generateServiceFileName = (customerName, ticketId, extension) => {
    const now = new Date();

    // Format Date: YYYYMMDD
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}${month}${day}`;

    // Format Time: HHMMSS
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timeStr = `${hours}${minutes}${seconds}`;

    // Clean Customer Name: Replace spaces with underscores
    const cleanCustomerName = (customerName || 'Customer').trim().replace(/\s+/g, '_');

    // Clean Extension: Remove leading dot if present
    const cleanExtension = extension ? extension.replace(/^\./, '').toLowerCase() : 'bin';

    return `Sc_${cleanCustomerName}_${ticketId || '0'}_${dateStr}_${timeStr}.${cleanExtension}`;
};

/**
 * Example Usage:
 * 
 * import { generateServiceFileName } from '../utils/fileHelpers';
 * 
 * const name = "Zydus Wellness Products Limited";
 * const id = "120";
 * const ext = "jpg";
 * 
 * const fileName = generateServiceFileName(name, id, ext);
 * console.log(fileName); 
 * // Output: Sc_Zydus_Wellness_Products_Limited_120_20260205_090530.jpg
 */
