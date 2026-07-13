import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Entypo from 'react-native-vector-icons/Entypo';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import AppContext from '../Context/AppContext';
import { useContext } from 'react';

// Convert status code to readable label
const getStatusLabel = (statusCode) => {
  switch (statusCode?.toString()) {
    case '-3':
      return 'Open';
    case '-2':
      return 'Pending';
    case '-1':
      return 'Closed';
    case '3':
      return 'Resolved';
    case '4':
      return 'Waiting Customer';
    case '5':
      return 'Waiting Parts';
    default:
      return 'Unknown';
  }
};

// Open: '-3 ',
// Pending: '-2',
// Closed: '-1',

// Get status badge color
const getStatusColor = (statusCode) => {
  switch (statusCode?.toString()) {
    case '-3':
      return '#4caf50'; // green - Open
    case '-2':
      return '#ff9800'; // orange - Pending
    case '-1':
      return '#f44336'; // red - Closed
    case '3':
      return '#9c27b0'; // purple - Resolved
    case '4':
      return '#ffc107'; // amber - Waiting Customer
    case '5':
      return '#03a9f4'; // light blue - Waiting Parts
    default:
      return '#9e9e9e'; // grey - Unknown
  }
};


const getPriorityColor = priority => {
  switch (priority) {
    case 'H':
      return '#f44336'; // Red
    case 'M':
      return '#ff9800'; // Orange
    case 'L':
      return '#2196f3'; // Blue
    default:
      return '#9e9e9e'; // Grey
  }
};

export default function TicketCard({ ticket }) {
  const navigation = useNavigation();
  const { setIsEditing } = useContext(AppContext);
  const handleEditBtn = () => {
    if (ticket.CallID) {
      navigation.navigate('TicketDetails', { id: ticket.CallID || 'unknown' });
      // Set setIsEditing to true when navigating from the card's edit button
      setIsEditing(true);
    }
  };

  const handleCall = () => {
    if (ticket.Telephone) {
      Linking.openURL(`tel:${ticket.Telephone}`);
    } else {
      console.warn('No telephone number available for ticket:', ticket.CallID);
    }
  };
  const priorityFullName = (priority) => {
    switch (priority) {
      case 'H':
        return 'High';
      case 'M':
        return 'Medium';
      case 'L':
        return 'Low';
      default:
        return 'Unknown';
    }
  };

  const handleMap = () => {
    if (ticket.BPShipAddr) {
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        ticket.BPShipAddr,
      )}`;
      Linking.openURL(mapUrl);
    } else {
      console.warn('No address available for ticket:', ticket.CallID);
    }
  };
  function getDateOnly(dateTime) {
    if (!dateTime) return 'N/A';
    return dateTime.split(" ")[0];
  }

  return (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('TicketDetails', { id: ticket.CallID || 'unknown' })
      }
      style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.time}>Scheduled Target Date : <Text style={styles.date}></Text>{getDateOnly(ticket.StartDate)}</Text>
        {/* <Text style={styles.date}>{getDateOnly(ticket.StartDate) || 'N/A'}</Text> */}
        <TouchableOpacity onPress={handleEditBtn}>
          <Icon name="create-outline" size={24} color="#007bff" />
        </TouchableOpacity>
      </View>

      <View style={styles.details}>
        <View style={styles.row}>
          <View style={styles.dot} />
          <Text style={styles.ticketId}> Ticket ID: {ticket.CallID || 'N/A'}</Text>

          <Text
            style={[
              styles.priority,
              { backgroundColor: getPriorityColor(ticket.Priority) },
            ]}>
            {priorityFullName(ticket.Priority) || 'N/A'}
          </Text>

          <Text
            style={[
              styles.status,
              { backgroundColor: getStatusColor(ticket.Status) },
            ]}>
            {getStatusLabel(ticket.Status)}
          </Text>
          {ticket.Telephone && ticket.Telephone !== 'N/A' && (
            <Text style={styles.telephoneParallel}>
              (Tel: {ticket.Telephone})
            </Text>
          )}
        </View>

        <Text style={styles.issue}>
          {ticket.Subject || 'No Subject'}{' '}
          <Text style={styles.forklift}>{ticket.ItemName ? ticket.ItemName : 'No Item Assigned'}</Text>
        </Text>

        <View style={styles.locationRow}>
          <Entypo name="location-pin" size={16} color="gray" />
          <Text style={styles.locationText}>
            {ticket.BPShipAddr || 'No Address'}
          </Text>
        </View>

        <View style={styles.iconRow}>
          <TouchableOpacity onPress={handleMap}>
            <Entypo name="map" size={24} color="#3f51b5" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleCall}>
            <Ionicons name="call" size={24} color="#009688" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// const styles = StyleSheet.create({
//   card: {
//     backgroundColor: '#fff',
//     borderRadius: 8,
//     padding: 15,
//     marginBottom: 10,
//     marginHorizontal: 5,
//     elevation: 2,
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   time: {
//     fontWeight: 'bold',
//     fontSize: 14,
//   },
//   date: {
//     fontSize: 12,
//     color: 'gray',
//   },
//   details: {
//     marginTop: 10,
//   },
//   dot: {
//     height: 10,
//     width: 10,
//     borderRadius: 5,
//     backgroundColor: 'red',
//     marginRight: 5,
//   },
//   ticketId: {
//     fontWeight: 'bold',
//     marginRight: 10,
//   },
//   priority: {
//     paddingHorizontal: 6,
//     paddingVertical: 2,
//     borderRadius: 4,
//     color: '#fff',
//     fontSize: 10,
//     marginRight: 5,
//   },
//   status: {
//     color: '#fff',
//     fontSize: 10,
//     paddingHorizontal: 6,
//     paddingVertical: 2,
//     borderRadius: 4,
//   },
//   issue: {
//     marginTop: 5,
//     fontSize: 13,
//     fontWeight: '600',
//   },
//   forklift: {
//     fontWeight: '400',
//     color: '#666',
//   },
//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: 5,
//   },
//   locationText: {
//     fontSize: 12,
//     color: 'gray',
//     marginLeft: 4,
//   },
//   row: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 6,
//   },
//   iconRow: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     marginTop: 10,
//     gap: 20,
//   },
//   // Modified telephoneParallel style
//   telephoneParallel: {
//     marginLeft: 10,
//     fontSize: 12,
//     // Highlighted color
//     color: '#007bff', // Using the primary blue color for emphasis
//     fontWeight: 'bold', // Making it bold
//     alignSelf: 'flex-end',
//   },
// });
const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 8,

    // Better shadow (Android + iOS)
    // elevation: 4,
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: 2 },
    // shadowOpacity: 0.08,
    // shadowRadius: 4,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  time: {
    fontWeight: '600',
    fontSize: 13,
    color: '#333',
  },

  date: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },

  details: {
    marginTop: 10,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
  },

  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: '#f44336',
    marginRight: 6,
  },

  ticketId: {
    fontWeight: '600',
    marginRight: 8,
    fontSize: 13,
    color: '#111',
  },

  priority: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    color: '#fff',
    fontSize: 10,
    marginRight: 6,
    overflow: 'hidden',
  },

  status: {
    color: '#fff',
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 6,
  },

  telephoneParallel: {
    marginLeft: 8,
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
  },

  issue: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },

  forklift: {
    fontWeight: '400',
    color: '#6b7280',
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },

  locationText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
    flex: 1,
  },

  iconRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 18,
  },
});
