import { Text, View, SafeAreaView, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native'
import React from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useNavigation } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { logoutUser } from '../../redux/authSlice'
import Header from '../Header'

const menuItems = [
  { icon: 'cube-outline', label: 'My Orders', route: 'Orders', color: '#3B82F6' },
  { icon: 'chatbubbles-outline', label: 'My Queries', route: 'Query', color: '#8B5CF6' },
  { icon: 'add-circle-outline', label: 'Create Query', route: 'Query', params: { openModal: true }, color: '#10B981' },
  { icon: 'shield-checkmark-outline', label: 'Security', route: 'Security', color: '#F59E0B' },
  { icon: 'location-outline', label: 'My Addresses', route: 'Address', color: '#EF4444' },
  { icon: 'heart-outline', label: 'Wishlist', route: 'Wishlist', color: '#EC4899' },
  { icon: 'shield-checkmark-outline', label: 'Privacy Policy', route: 'PrivacyPolicy', color: '#6366F1' },
  { icon: 'refresh-outline', label: 'Refund Policy', route: 'RefundPolicy', color: '#F59E0B' },
  { icon: 'document-text-outline', label: 'Terms of Service', route: 'TermsOfService', color: '#6B7280' },
]

const ProfileScreen = () => {
  const navigation = useNavigation<any>()
  const dispatch = useDispatch<AppDispatch>()
  const { user, loading } = useSelector((state: RootState) => state.auth)

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => dispatch(logoutUser()) },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-white`}>
        <Header title="Profile" subtitle="Loading..." style={{ paddingTop: 40, paddingBottom: 28 }} />
        <View style={tw`flex-1 items-center justify-center`}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[#F8FAFC]`}>
      <ScrollView contentContainerStyle={tw`pb-8`} showsVerticalScrollIndicator={false}>
        {/* Gradient Header */}
        <View style={tw`bg-blue-600 pb-12 rounded-b-[32px] shadow-lg items-center pt-4`}>
          <View style={tw`w-20 h-20 rounded-full bg-white/20 items-center justify-center mb-3 border-2 border-white/30`}>
            <Text style={tw`text-white text-3xl font-black`}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>
          <Text style={tw`text-xl font-black text-white`}>{user?.name || 'User Name'}</Text>
          <Text style={tw`text-blue-200 text-sm font-medium mt-1`}>{user?.email || 'user@example.com'}</Text>
          <View style={tw`bg-white/20 px-4 py-1.5 rounded-full mt-3`}>
            <Text style={tw`text-white text-[10px] font-black uppercase tracking-wider`}>Verified Account</Text>
          </View>
        </View>

        {/* Menu Grid */}
        <View style={tw`flex-row flex-wrap gap-3 px-5 -mt-6`}>
          {menuItems.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => navigation.navigate(item.route, item.params || {})}
              activeOpacity={0.7}
              style={tw`bg-white rounded-[24px] p-4 border border-gray-200/80 shadow-sm w-[48%] items-center`}
            >
              <View style={[tw`w-12 h-12 rounded-full items-center justify-center mb-2`, { backgroundColor: `${item.color}15` }]}>
                <Icon name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={tw`text-gray-900 font-black text-xs text-center`}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.7}
          style={tw`mx-5 mt-6 bg-white border border-red-200 rounded-[22px] py-4 flex-row items-center justify-center shadow-sm`}
        >
          <Icon name="log-out-outline" size={20} color="#EF4444" />
          <Text style={tw`text-red-500 font-black text-sm uppercase tracking-wider ml-2`}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

export default ProfileScreen
