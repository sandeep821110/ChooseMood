import { Text, View, FlatList, ActivityIndicator, SafeAreaView, TouchableOpacity, RefreshControl, TextInput, Modal, Alert, ScrollView } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import { useRoute } from '@react-navigation/native'
import axios from 'axios'
import storage from '../utils/storage'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { API } from '../utils/config'

const Query = () => {
  const route = useRoute<any>();
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedQuery, setSelectedQuery] = useState<any>(null);

  // Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')

  const API_URL = API.QUERIES;

  const createQuery = async () => {
    if (!name || !email || !message) {
      Alert.alert('Error', 'Please fill in Name, Email, and Message');
      return;
    }

    setSubmitLoading(true);
    try {
      const token = await storage.getStringAsync('token');
      const res = await axios.post(`${API_URL}/create`, {
        name,
        email,
        phone,
        message
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.status === 201 || res.status === 200) {
        Alert.alert('Success', 'Query submitted successfully!');
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
        setShowModal(false);
        fetchQueries();
      }
    } catch (error: any) {
      console.error('Create Query Error:', error.response?.data || error.message);
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit query');
    } finally {
      setSubmitLoading(false);
    }
  };

  const fetchQueries = useCallback(async () => {
    try {
      const token = await storage.getStringAsync('token');

      // Before fetch: Check authentication
      if (!token) {
        setLoading(false);
        setRefreshing(false);
        Alert.alert('Unauthorized', 'Please login to view your queries');
        return;
      }

      const res = await axios.get(`${API_URL}/user/my-queries`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      // Handle different response formats
      let queriesData = [];
      if (Array.isArray(res.data)) {
        queriesData = res.data;
      } else if (res.data?.data && Array.isArray(res.data.data)) {
        queriesData = res.data.data;
      } else if (res.data?.queries && Array.isArray(res.data.queries)) {
        queriesData = res.data.queries;
      } else if (typeof res.data === 'object') {
        // Single query returned as object
        queriesData = [res.data];
      }
      
      setQueries(queriesData);
    } catch (error: any) {
      if (error.response?.status === 401) {
        Alert.alert('Authentication Error', 'Session expired. Please login again.');
      } else {
        Alert.alert('Error', `Failed to load queries: ${error.message}`);
      }
      setQueries([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchQueries();

    // Open modal if triggered from another screen (like Profile)
    if (route.params?.openModal) {
      setShowModal(true);
      // Pre-fill user info for convenience
      const fillUserInfo = async () => {
        const storedName = await storage.getStringAsync('userName');
        const storedEmail = await storage.getStringAsync('userEmail');
        if (storedName) setName(storedName);
        if (storedEmail) setEmail(storedEmail);
      };
      fillUserInfo();
    }
  }, [route.params, fetchQueries]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchQueries();
  }, [fetchQueries]);

  const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'resolved': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-rose-100 text-rose-700';
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white`}>
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text style={tw`mt-4 text-gray-500 font-medium`}>Loading your queries...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-gray-50`}>
      {/* Header */}
      <View style={tw`p-6 flex-row justify-between items-center bg-white border-b border-gray-100 shadow-sm`}>
        <Text style={tw`text-2xl font-black text-gray-900`}>My Queries</Text>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={tw`bg-rose-500 p-2 rounded-xl shadow-md shadow-rose-500/30`}
        >
          <Icon name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={queries || []}
        keyExtractor={(item: any, index: number) => item._id || item.id || `query-${index}`}
        contentContainerStyle={tw`p-4 pb-10`}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7C3AED']} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={tw`bg-white p-5 rounded-3xl mb-4 shadow-sm border border-gray-100`}>
            <View style={tw`flex-row justify-between items-start mb-3`}>
              <View style={tw`flex-1 mr-2`}>
                <Text style={tw`text-lg font-bold text-gray-900`}>{item.name || 'Support Request'}</Text>
                <Text style={tw`text-xs text-gray-400 mt-1 font-medium tracking-wider uppercase`}>
                  ID: {(item._id || item.id)?.substring(0, 8)}
                </Text>
              </View>
              <View style={tw`px-3 py-1 rounded-full ${getStatusStyle(item.status)}`}>
                <Text style={tw`text-[10px] font-black uppercase tracking-tighter`}>
                  {item.status || 'Active'}
                </Text>
              </View>
            </View>

            <View style={tw`mb-3 flex-row flex-wrap`}>
              {item.email && (
                <View style={tw`flex-row items-center mr-4 mb-1`}>
                  <Icon name="mail-outline" size={13} color="#6B7280" />
                  <Text style={tw`text-gray-500 text-xs ml-1 font-medium`}>{item.email}</Text>
                </View>
              )}
              {item.phone && (
                <View style={tw`flex-row items-center mb-1`}>
                  <Icon name="call-outline" size={13} color="#6B7280" />
                  <Text style={tw`text-gray-500 text-xs ml-1 font-medium`}>{item.phone}</Text>
                </View>
              )}
            </View>

            <Text style={tw`text-gray-600 leading-5 text-sm mb-2`}>
              {item.message || 'No message content.'}
            </Text>

            <View style={tw`mt-4 flex-row items-center justify-between`}>
              <View style={tw`flex-row items-center`}>
                <Icon name="time-outline" size={14} color="#9CA3AF" />
                <Text style={tw`text-xs text-gray-400 ml-1 font-medium`}>
                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Just now'}
                </Text>
              </View>
              <TouchableOpacity 
                onPress={() => {
                  setSelectedQuery(item);
                  setShowDetailsModal(true);
                }}
                style={tw`flex-row items-center`}
              >
                <Text style={tw`text-rose-500 text-xs font-bold mr-1`}>View Details</Text>
                <Icon name="chevron-forward" size={14} color="#7C3AED" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={tw`mt-20 items-center justify-center p-10`}>
            <View style={tw`bg-white p-6 rounded-full shadow-sm mb-6`}>
              <Icon name="chatbox-ellipses-outline" size={60} color="#D1D5DB" />
            </View>
            <Text style={tw`text-xl font-bold text-gray-800`}>No Queries Found</Text>
            <Text style={tw`text-gray-500 text-center mt-2 leading-5 px-6`}>
              Submit a support request and our team will get back to you.
            </Text>
            <TouchableOpacity
              onPress={() => setShowModal(true)}
              style={tw`mt-8 bg-rose-500 px-8 py-3 rounded-2xl shadow-md shadow-rose-500/30`}
            >
              <Text style={tw`text-white font-bold`}>Submit New Query</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={tw`flex-1 bg-black/50 justify-end`}>
          <View style={tw`bg-white rounded-t-[40px] p-8 h-[85%]`}>
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <Text style={tw`text-2xl font-black text-gray-900`}>New Query</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Icon name="close-circle" size={32} color="#D1D5DB" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={tw`mb-4`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Your Name</Text>
                <TextInput
                  placeholder="John Doe"
                  value={name}
                  onChangeText={setName}
                  style={tw`bg-gray-100 rounded-2xl p-4 text-base border border-gray-100 text-gray-900`}
                />
              </View>

              <View style={tw`mb-4`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Email Address</Text>
                <TextInput
                  placeholder="example@mail.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  style={tw`bg-gray-100 rounded-2xl p-4 text-base border border-gray-100 text-gray-900`}
                />
              </View>

              <View style={tw`mb-4`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Phone Number</Text>
                <TextInput
                  placeholder="+1 234 567 890"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  style={tw`bg-gray-100 rounded-2xl p-4 text-base border border-gray-100 text-gray-900`}
                />
              </View>

              <View style={tw`mb-8`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Your Message</Text>
                <TextInput
                  placeholder="How can we help you?"
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={tw`bg-gray-100 rounded-2xl p-4 text-base border border-gray-100 text-gray-900 h-32`}
                />
              </View>

              <TouchableOpacity
                onPress={createQuery}
                disabled={submitLoading}
                style={tw`${submitLoading ? 'bg-rose-300' : 'bg-rose-500'} p-5 rounded-2xl shadow-lg shadow-rose-500/30 items-center`}
              >
                {submitLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Submit Query</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Query Details Modal */}
      <Modal visible={showDetailsModal} animationType="slide" transparent={true}>
        <View style={tw`flex-1 bg-black/50 justify-end`}>
          <View style={tw`bg-white rounded-t-[40px] p-8 h-[90%]`}>
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <Text style={tw`text-2xl font-black text-gray-900`}>Query Details</Text>
              <TouchableOpacity onPress={() => setShowDetailsModal(false)}>
                <Icon name="close-circle" size={32} color="#D1D5DB" />
              </TouchableOpacity>
            </View>

            {selectedQuery && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Status Badge */}
                <View style={tw`flex-row items-center mb-6`}>
                  <View style={tw`px-4 py-2 rounded-full ${getStatusStyle(selectedQuery.status)}`}>
                    <Text style={tw`text-sm font-black uppercase tracking-tighter`}>
                      {selectedQuery.status || 'Active'}
                    </Text>
                  </View>
                  <Text style={tw`ml-4 text-xs text-gray-500 font-medium`}>
                    ID: {(selectedQuery._id || selectedQuery.id)?.substring(0, 16)}
                  </Text>
                </View>

                {/* Name */}
                <View style={tw`mb-6 pb-4 border-b border-gray-200`}>
                  <Text style={tw`text-xs font-bold text-gray-500 uppercase tracking-wide mb-2`}>Name</Text>
                  <Text style={tw`text-lg font-semibold text-gray-900`}>{selectedQuery.name}</Text>
                </View>

                {/* Email */}
                <View style={tw`mb-6 pb-4 border-b border-gray-200`}>
                  <View style={tw`flex-row items-center mb-2`}>
                    <Icon name="mail-outline" size={16} color="#6B7280" />
                    <Text style={tw`text-xs font-bold text-gray-500 uppercase tracking-wide ml-2`}>Email</Text>
                  </View>
                  <Text style={tw`text-base text-gray-900`}>{selectedQuery.email}</Text>
                </View>

                {/* Phone */}
                {selectedQuery.phone && (
                  <View style={tw`mb-6 pb-4 border-b border-gray-200`}>
                    <View style={tw`flex-row items-center mb-2`}>
                      <Icon name="call-outline" size={16} color="#6B7280" />
                      <Text style={tw`text-xs font-bold text-gray-500 uppercase tracking-wide ml-2`}>Phone</Text>
                    </View>
                    <Text style={tw`text-base text-gray-900`}>{selectedQuery.phone}</Text>
                  </View>
                )}

                {/* Message */}
                <View style={tw`mb-6 pb-4 border-b border-gray-200`}>
                  <Text style={tw`text-xs font-bold text-gray-500 uppercase tracking-wide mb-2`}>Message</Text>
                  <Text style={tw`text-base leading-6 text-gray-700`}>{selectedQuery.message}</Text>
                </View>

                {/* Date */}
                <View style={tw`flex-row items-center mb-8`}>
                  <Icon name="calendar-outline" size={16} color="#9CA3AF" />
                  <Text style={tw`text-xs text-gray-500 ml-2 font-medium`}>
                    Submitted: {selectedQuery.createdAt ? new Date(selectedQuery.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Just now'}
                  </Text>
                </View>

                {/* Response (if available) */}
                {selectedQuery.response && (
                  <View style={tw`mb-6 pb-4 bg-green-50 border border-green-200 rounded-2xl p-4`}>
                    <Text style={tw`text-xs font-bold text-green-700 uppercase tracking-wide mb-2`}>Our Response</Text>
                    <Text style={tw`text-base leading-6 text-green-900`}>{selectedQuery.response}</Text>
                  </View>
                )}

                {/* Close Button */}
                <TouchableOpacity
                  onPress={() => setShowDetailsModal(false)}
                  style={tw`bg-gray-900 p-4 rounded-2xl shadow-lg items-center mt-4`}
                >
                  <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

export default Query
