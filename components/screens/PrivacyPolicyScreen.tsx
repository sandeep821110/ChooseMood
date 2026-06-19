import { Text, View, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'

const PrivacyPolicyScreen = () => {
  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <View style={tw`px-5 pt-4 pb-2 flex-row items-center gap-3`}>
        <Icon name="shield-checkmark-outline" size={28} color="#3B82F6" />
        <Text style={tw`text-2xl font-black text-gray-900`}>Privacy Policy</Text>
      </View>
      <Text style={tw`text-gray-400 text-xs px-5 mb-4`}>Last updated: May 24, 2026</Text>
      <ScrollView contentContainerStyle={tw`px-5 pb-10`} showsVerticalScrollIndicator={false}>
        <Section title="1. Information We Collect">
          <Text style={tw`text-gray-700 text-sm leading-6 mb-2`}>When you use ChooseMood, we collect the following types of information:</Text>
          {bullet('Account Information: Name, email, phone number, shipping address, and password.')}
          {bullet('Order Information: Products purchased, payment details (Razorpay), order history.')}
          {bullet('Device Information: IP address, browser type, device type.')}
          {bullet('Usage Data: Pages visited, search queries, products viewed.')}
        </Section>

        <Section title="2. How We Use Your Information">
          {bullet('Process and fulfill your orders.')}
          {bullet('Provide customer support.')}
          {bullet('Improve our products and services.')}
          {bullet('Send personalized recommendations (with consent).')}
          {bullet('Prevent fraud and security incidents.')}
        </Section>

        <Section title="3. Data Sharing">
          <Text style={tw`text-gray-700 text-sm leading-6 mb-2`}>We do not sell your personal information. We may share data with payment processors (Razorpay), shipping carriers, and as required by law.</Text>
        </Section>

        <Section title="4. Data Security">
          <Text style={tw`text-gray-700 text-sm leading-6`}>We use SSL encryption, secure payment gateways, and regular security audits to protect your data.</Text>
        </Section>

        <Section title="5. Your Rights">
          {bullet('Access and review your data.')}
          {bullet('Request correction or deletion.')}
          {bullet('Opt out of marketing.')}
          {bullet('Withdraw consent.')}
        </Section>

        <Section title="6. Contact">
          <Text style={tw`text-gray-700 text-sm leading-6`}>Email: support@choosemood.in</Text>
        </Section>
      </ScrollView>
    </SafeAreaView>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={tw`mb-6`}>
    <Text style={tw`text-lg font-black text-gray-900 mb-2`}>{title}</Text>
    {children}
  </View>
)

const bullet = (text: string) => (
  <View key={text} style={tw`flex-row items-start mb-1.5`}>
    <Text style={tw`text-gray-400 mr-2 mt-0.5`}>•</Text>
    <Text style={tw`text-gray-700 text-sm flex-1 leading-5`}>{text}</Text>
  </View>
)

export default PrivacyPolicyScreen
