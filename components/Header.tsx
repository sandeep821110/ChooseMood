import React from 'react'
import { View, Text, TouchableOpacity, ViewStyle } from 'react-native'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'

interface HeaderProps {
  title: string
  subtitle?: string
  showBack?: boolean
  onBack?: () => void
  rightElement?: React.ReactNode
  style?: ViewStyle
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, showBack, onBack, rightElement, style }) => {
  return (
    <View style={[tw`px-6 py-5 flex-row items-center bg-white border-b border-gray-50`, style]}>
      {showBack && (
        <TouchableOpacity
          onPress={onBack}
          style={tw`bg-gray-100 p-2 rounded-xl mr-4`}
        >
          <Icon name="chevron-back" size={24} color="#1F2937" />
        </TouchableOpacity>
      )}
      <View style={tw`flex-1`}>
        <Text style={tw`text-2xl font-black text-gray-900`}>{title}</Text>
        {subtitle && (
          <Text style={tw`text-gray-400 text-xs font-bold mt-0.5`}>{subtitle}</Text>
        )}
      </View>
      {rightElement && (
        <View>{rightElement}</View>
      )}
    </View>
  )
}

export default Header
