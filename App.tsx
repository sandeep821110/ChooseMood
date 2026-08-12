import React, { useEffect } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import RNBootSplash from 'react-native-bootsplash';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store, RootState, AppDispatch } from './redux/store';
import { initializeAuth, logoutUser } from './redux/authSlice';

// Auth
import Login from './components/auth/Login';
import SignUp from './components/auth/SignUp';

// Screens
import HomeScreen from './components/screens/HomeScreen';
import Query from './components/screens/Query';
import CartScreen from './components/screens/CartScreen';
import WishlistScreen from './components/screens/WishlistScreen';
import OrdersScreen from './components/screens/OrdersScreen';
import ProfileScreen from './components/screens/ProfileScreen';
import ProductDetails from './components/product/ProductDetails';
import CheckOutScreen from './components/screens/CheckOutScreen';
import PincodeScreen from './components/screens/PincodeScreen';
import AdressScreen from './components/screens/AdressScreen';
import CategoryScreen from './components/screens/CategoryScreen';
import PaymentScreen from './components/screens/Payment';
import OrderSuccessScreen from './components/screens/OrderSuccessScreen';
import SecurityScreen from './components/screens/SecurityScreen';
import InvoiceScreen from './components/screens/InvoiceScreen';
import PrivacyPolicyScreen from './components/screens/PrivacyPolicyScreen';
import RefundPolicyScreen from './components/screens/RefundPolicyScreen';
import TermsOfServiceScreen from './components/screens/TermsOfServiceScreen';
import WriteReviewScreen from './components/screens/WriteReviewScreen';

const TAB_ICONS: Record<string, string> = {
  Home: 'home-outline',
  Categories: 'grid-outline',
  Wishlist: 'heart-outline',
  Cart: 'cart-outline',
  Profile: 'person-outline',
};

function renderTabIcon(routeName: string, color: string, size: number) {
  return <Icon name={TAB_ICONS[routeName] || 'ellipse-outline'} size={size} color={color} />;
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const dispatch = useDispatch<AppDispatch>();
  const cartCount = useSelector((state: RootState) =>
    state.cart.items.reduce((sum, item) => sum + (item.quantity || 1), 0)
  );
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }: { color: string; size: number }) =>
          renderTabIcon(route.name, color, size),
        tabBarActiveTintColor: '#7C3AED',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: '#ffffff',
          borderTopWidth: 0,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
        },
        headerShown: false,
        tabBarBadge: route.name === 'Cart' ? (cartCount > 0 ? cartCount : undefined) : undefined,
      })}
    >
      <Tab.Screen name="Home">
        {(props) => <HomeScreen {...props} onLogout={() => dispatch(logoutUser())} />}
      </Tab.Screen>
      <Tab.Screen name="Categories" component={CategoryScreen} />
      <Tab.Screen name="Wishlist" component={WishlistScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AppContent() {
  const isDarkMode = useColorScheme() === 'dark';
  const dispatch = useDispatch<AppDispatch>();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    dispatch(initializeAuth());
  }, [dispatch]);

  useEffect(() => {
    if (isInitialized) {
      RNBootSplash.hide({ fade: true });
    }
  }, [isInitialized]);

  if (!isInitialized) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <NavigationContainer>
        <Stack.Navigator>
          {!isAuthenticated ? (
            <>
              <Stack.Screen name="Login" options={{ headerShown: false }}>
                {(props) => <Login {...props} onLoginSuccess={() => dispatch(initializeAuth())} />}
              </Stack.Screen>
              <Stack.Screen name="SignUp" options={{ headerShown: false }}>
                {(props) => <SignUp {...props} onLoginSuccess={() => dispatch(initializeAuth())} />}
              </Stack.Screen>
            </>
          ) : (
            <>
              <Stack.Screen name="Main" options={{ headerShown: false }} component={MainTabs} />
              <Stack.Screen name="Query" component={Query} options={{ title: 'My Queries' }} />
              <Stack.Screen name="ProductDetails" component={ProductDetails} options={{ headerShown: false }} />
              <Stack.Screen name="CheckOut" component={CheckOutScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Pincode" component={PincodeScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Address" component={AdressScreen} options={{ title: 'My Addresses' }} />
              <Stack.Screen name="Payment" component={PaymentScreen} options={{ headerShown: false }} />
              <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} options={{ headerShown: false, gestureEnabled: false }} />
              <Stack.Screen name="Orders" component={OrdersScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Security" component={SecurityScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Invoice" component={InvoiceScreen} options={{ headerShown: false }} />
              <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ title: 'Privacy Policy' }} />
              <Stack.Screen name="RefundPolicy" component={RefundPolicyScreen} options={{ title: 'Refund Policy' }} />
              <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} options={{ title: 'Terms of Service' }} />
              <Stack.Screen name="WriteReview" component={WriteReviewScreen} options={{ headerShown: false }} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
