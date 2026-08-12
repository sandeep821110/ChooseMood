import { Text, View, SafeAreaView, TouchableOpacity, ScrollView, FlatList, Alert, ActivityIndicator, TextInput, Modal, Switch } from 'react-native'
import React, { useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { fetchAddresses, addAddress, deleteAddress, setDefaultAddress, updateAddress, Address } from '../../redux/addressSlice'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useFocusEffect } from '@react-navigation/native'
import api from '../utils/api'
import { API } from '../utils/config'

const AdressScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { addresses, loading } = useSelector((state: RootState) => state.address);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [isVerifyingPincode, setIsVerifyingPincode] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const emptyAddress: Partial<Address> = {
    fullName: '',
    email: '',
    phoneNumber: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    pincode: '',
    landmark: '',
    isDefault: false,
  };

  const [newAddress, setNewAddress] = useState<Partial<Address>>(emptyAddress);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchAddresses());
    }, [dispatch])
  );

  const verifyPincode = async (code: string) => {
    if (code.length !== 6) return;

    setIsVerifyingPincode(true);
    setPincodeError(null);
    try {
      const response = await api.get(`${API.PINCODE}/${code}`);
      if (response.data) {
        setNewAddress(prev => ({
          ...prev,
          city: response.data.city,
          pincode: code
        }));
      }
    } catch {
      setPincodeError('Delivery not available for this pincode');
      setNewAddress(prev => ({ ...prev, city: '' }));
    } finally {
      setIsVerifyingPincode(false);
    }
  };

  const validateForm = () => {
    if (!newAddress.fullName || newAddress.fullName.trim().length < 3) {
      Alert.alert('Validation Error', 'Full Name must be at least 3 characters long');
      return false;
    }

    const phoneRegex = /^[0-9]{10}$/;
    if (!newAddress.phoneNumber || !phoneRegex.test(newAddress.phoneNumber)) {
      Alert.alert('Validation Error', 'Please enter a valid 10-digit phone number');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (newAddress.email && !emailRegex.test(newAddress.email)) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return false;
    }

    if (!newAddress.pincode || newAddress.pincode.length !== 6) {
      Alert.alert('Validation Error', 'Please enter a valid 6-digit pincode');
      return false;
    }

    if (!newAddress.addressLine1 || newAddress.addressLine1.trim().length < 5) {
      Alert.alert('Validation Error', 'Address Line 1 must be at least 5 characters long');
      return false;
    }

    if (!newAddress.city || newAddress.city.trim().length < 2) {
      Alert.alert('Validation Error', 'Please enter a valid City');
      return false;
    }

    if (pincodeError) {
      Alert.alert('Invalid Pincode', 'We do not deliver to this pincode. Please use a serviceable one.');
      return false;
    }

    return true;
  };

  const handleSaveAddress = async () => {
    if (!validateForm()) return;

    try {
      let resultAction;
      if (editingAddressId) {
        resultAction = await dispatch(updateAddress({ id: editingAddressId, addressData: newAddress }));
      } else {
        resultAction = await dispatch(addAddress(newAddress));
      }

      if (addAddress.fulfilled.match(resultAction) || updateAddress.fulfilled.match(resultAction)) {
        closeModal();
      } else {
        const errorMsg = (resultAction.payload as string) || 'Failed to save address';
        Alert.alert('Error', errorMsg);
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingAddressId(null);
    setNewAddress(emptyAddress);
    setPincodeError(null);
  };

  const openEditModal = (address: Address) => {
    setEditingAddressId(address._id);
    setNewAddress({
      fullName: address.fullName,
      email: address.email,
      phoneNumber: address.phoneNumber,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city,
      pincode: address.pincode,
      landmark: address.landmark,
      isDefault: address.isDefault,
    });
    setModalVisible(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Address',
      'Are you sure you want to remove this address? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Delete',
          onPress: () => {
            dispatch(deleteAddress(id));
          },
          style: 'destructive'
        }
      ],
      { cancelable: true }
    );
  };

  const renderAddressItem = ({ item }: { item: Address }) => (
    <View style={tw`bg-white p-6 rounded-[35px] mb-5 shadow-sm border ${item.isDefault ? 'border-rose-500' : 'border-gray-100'}`}>
      <View style={tw`flex-row justify-between items-start mb-3`}>
        <View style={tw`flex-row items-center flex-1`}>
            <View style={tw`${item.isDefault ? 'bg-rose-500' : 'bg-gray-100'} p-2.5 rounded-xl mr-3 shadow-sm`}>
                <Icon name="location" size={20} color={item.isDefault ? 'white' : '#4B5563'} />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-lg font-black text-gray-900`} numberOfLines={1}>{item.fullName}</Text>
              {item.isDefault && (
                <View style={tw`bg-rose-100 self-start px-2 py-0.5 rounded-md mt-0.5`}>
                  <Text style={tw`text-rose-700 text-[9px] font-black uppercase tracking-tighter`}>Default Shipping</Text>
                </View>
              )}
            </View>
        </View>

        <View style={tw`flex-row gap-2`}>
            <TouchableOpacity
              onPress={() => openEditModal(item)}
              style={tw`bg-rose-50 p-2.5 rounded-xl border border-rose-100`}
            >
                <Icon name="create-outline" size={18} color="#7C3AED" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDelete(item._id)}
              style={tw`bg-red-50 p-2.5 rounded-xl border border-red-100`}
            >
                <Icon name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
        </View>
      </View>

      <View style={tw`pl-13`}>
        <Text style={tw`text-gray-600 font-bold text-sm leading-5`}>{item.addressLine1}</Text>
        {item.addressLine2 ? <Text style={tw`text-gray-500 font-medium text-sm mt-0.5`}>{item.addressLine2}</Text> : null}
        <Text style={tw`text-gray-500 font-medium text-sm mt-0.5`}>{item.city} - {item.pincode}</Text>

        <View style={tw`flex-row items-center mt-3 gap-4`}>
          <View style={tw`flex-row items-center bg-gray-50 px-3 py-1.5 rounded-full`}>
            <Icon name="call-outline" size={12} color="#6B7280" />
            <Text style={tw`text-gray-900 font-black text-[11px] ml-1.5`}>{item.phoneNumber}</Text>
          </View>

          {!item.isDefault && (
            <TouchableOpacity
              onPress={() => dispatch(setDefaultAddress(item._id))}
              style={tw`flex-row items-center`}
            >
              <Icon name="checkmark-circle-outline" size={14} color="#7C3AED" />
              <Text style={tw`text-rose-500 font-black text-[11px] ml-1`}>Set Default</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-gray-50`}>
      <View style={tw`px-6 py-5 flex-row justify-between items-center bg-white border-b border-gray-50`}>
        <View>
          <Text style={tw`text-2xl font-black text-gray-900`}>My Addresses</Text>
          <Text style={tw`text-gray-400 text-xs font-bold`}>Manage your delivery locations</Text>
        </View>
        <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={tw`bg-gray-900 w-12 h-12 rounded-2xl items-center justify-center shadow-lg`}
        >
          <Icon name="add" size={28} color="white" />
        </TouchableOpacity>
      </View>

      {loading && addresses.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center`}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : addresses.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center p-10`}>
            <Icon name="map-outline" size={80} color="#D1D5DB" />
            <Text style={tw`text-xl font-black text-gray-900 mt-4`}>No Address Found</Text>
            <Text style={tw`text-gray-400 text-center mt-2 font-medium`}>Please add a delivery address to continue shopping.</Text>
        </View>
      ) : (
        <FlatList
          data={addresses}
          renderItem={renderAddressItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={tw`p-6`}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add/Edit Address Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={tw`flex-1 bg-black/50 justify-end`}>
            <View style={tw`bg-white rounded-t-[40px] p-8 h-[88%]`}>
                <View style={tw`flex-row justify-between items-center mb-6`}>
                    <Text style={tw`text-2xl font-black text-gray-900`}>
                        {editingAddressId ? 'Update Address' : 'Add New Address'}
                    </Text>
                    <TouchableOpacity onPress={closeModal}>
                        <Icon name="close" size={28} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                    <View style={tw`gap-4`}>
                        <TextInput
                            placeholder="Full Name *"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.fullName}
                            onChangeText={(text) => setNewAddress({...newAddress, fullName: text})}
                        />
                        <View style={tw`flex-row gap-4`}>
                            <View style={tw`flex-1`}>
                                <TextInput
                                    placeholder="Pincode *"
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900 ${pincodeError ? 'border border-red-500' : ''}`}
                                    value={newAddress.pincode}
                                    onChangeText={(text) => {
                                        setNewAddress({...newAddress, pincode: text});
                                        if (text.length === 6) verifyPincode(text);
                                        else setPincodeError(null);
                                    }}
                                />
                                {isVerifyingPincode && <ActivityIndicator style={tw`absolute right-3 top-4`} color="#7C3AED" />}
                                {pincodeError && <Text style={tw`text-red-500 text-[10px] font-black mt-1 ml-1 uppercase`}>{pincodeError}</Text>}
                            </View>
                            <TextInput
                                placeholder="Phone Number *"
                                keyboardType="phone-pad"
                                style={tw`bg-gray-50 p-4 rounded-2xl font-bold flex-1 text-gray-900`}
                                value={newAddress.phoneNumber}
                                onChangeText={(text) => setNewAddress({...newAddress, phoneNumber: text})}
                            />
                        </View>

                        <TextInput
                            placeholder="Address Line 1 (House No, Building) *"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.addressLine1}
                            onChangeText={(text) => setNewAddress({...newAddress, addressLine1: text})}
                        />
                        <TextInput
                            placeholder="Address Line 2 (Street, Area)"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.addressLine2}
                            onChangeText={(text) => setNewAddress({...newAddress, addressLine2: text})}
                        />
                         <TextInput
                            placeholder="Landmark"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.landmark}
                            onChangeText={(text) => setNewAddress({...newAddress, landmark: text})}
                        />
                        <TextInput
                            placeholder="City *"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.city}
                            onChangeText={(text) => setNewAddress({...newAddress, city: text})}
                        />

                        <TextInput
                            placeholder="Email Address"
                            keyboardType="email-address"
                            style={tw`bg-gray-50 p-4 rounded-2xl font-bold text-gray-900`}
                            value={newAddress.email}
                            onChangeText={(text) => setNewAddress({...newAddress, email: text})}
                        />

                        <View style={tw`flex-row items-center justify-between bg-gray-50 p-5 rounded-2xl mt-2`}>
                            <View style={tw`flex-row items-center`}>
                                <View style={tw`bg-rose-100 p-2 rounded-xl mr-3`}>
                                    <Icon name="star" size={18} color="#7C3AED" />
                                </View>
                                <View>
                                    <Text style={tw`font-black text-gray-900 text-sm`}>Set as Default</Text>
                                    <Text style={tw`text-gray-400 text-[10px] font-bold`}>Use this as primary delivery address</Text>
                                </View>
                            </View>
                            <Switch
                                value={newAddress.isDefault}
                                onValueChange={(value) => setNewAddress({...newAddress, isDefault: value})}
                                trackColor={{ false: "#E5E7EB", true: "#C4B5FD" }}
                                thumbColor={newAddress.isDefault ? "#7C3AED" : "#F3F4F6"}
                                ios_backgroundColor="#E5E7EB"
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        onPress={handleSaveAddress}
                        disabled={isVerifyingPincode || !!pincodeError}
                        style={tw`${isVerifyingPincode || !!pincodeError ? 'bg-gray-300' : 'bg-rose-500'} p-5 rounded-3xl mt-8 items-center shadow-lg shadow-rose-500/30`}
                    >
                        <Text style={tw`text-white font-black text-lg uppercase tracking-widest`}>
                            {editingAddressId ? 'Update Address' : 'Save Address'}
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

export default AdressScreen
