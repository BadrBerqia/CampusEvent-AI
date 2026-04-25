import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { COLORS } from '../components/theme';

// Screens
import { LoginScreen } from '../screens/LoginScreen';
import { AdminEventListScreen } from '../screens/admin/AdminEventListScreen';
import { EventFormScreen } from '../screens/admin/EventFormScreen';
import { EventCatalogScreen } from '../screens/student/EventCatalogScreen';
import { EventDetailScreen } from '../screens/student/EventDetailScreen';
import { FavoritesScreen } from '../screens/student/FavoritesScreen';
import { RegistrationsScreen } from '../screens/student/RegistrationsScreen';
import { AssistantScreen } from '../screens/student/AssistantScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

type AnyComponent = React.ComponentType<any>;

// ── Admin Stack ──────────────────────────────────────────────────────────────
function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminEventList" component={AdminEventListScreen as AnyComponent} />
      <Stack.Screen name="EventForm" component={EventFormScreen as AnyComponent} />
    </Stack.Navigator>
  );
}

// ── Student Catalog Stack ────────────────────────────────────────────────────
function CatalogStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="EventCatalog" component={EventCatalogScreen as AnyComponent} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen as AnyComponent} />
    </Stack.Navigator>
  );
}

// ── Favorites Stack ──────────────────────────────────────────────────────────
function FavoritesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="FavoritesList" component={FavoritesScreen as AnyComponent} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen as AnyComponent} />
    </Stack.Navigator>
  );
}

// ── Registrations Stack ──────────────────────────────────────────────────────
function RegistrationsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RegistrationsList" component={RegistrationsScreen as AnyComponent} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen as AnyComponent} />
    </Stack.Navigator>
  );
}

// ── Assistant Stack ──────────────────────────────────────────────────────────
function AssistantStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AssistantMain" component={AssistantScreen as AnyComponent} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen as AnyComponent} />
    </Stack.Navigator>
  );
}

// ── Student Bottom Tabs ──────────────────────────────────────────────────────
function StudentTabs() {
  const { logout } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.subtext,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="CatalogStack"
        component={CatalogStack}
        options={{
          tabBarLabel: 'Catalogue',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🗓️</Text>,
        }}
      />
      <Tab.Screen
        name="FavoritesStack"
        component={FavoritesStack}
        options={{
          tabBarLabel: 'Favoris',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>❤️</Text>,
        }}
      />
      <Tab.Screen
        name="RegistrationsStack"
        component={RegistrationsStack}
        options={{
          tabBarLabel: 'Inscriptions',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>✅</Text>,
        }}
      />
      <Tab.Screen
        name="AssistantStack"
        component={AssistantStack}
        options={{
          tabBarLabel: 'Assistant IA',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🤖</Text>,
        }}
      />
      <Tab.Screen
        name="Logout"
        component={EmptyScreen}
        options={{
          tabBarLabel: 'Déconnexion',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>↩️</Text>,
          tabBarButton: (props) => (
            <TouchableOpacity
              style={props.style as any}
              accessibilityRole="button"
              onPress={() =>
                Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Déconnexion', style: 'destructive', onPress: logout },
                ])
              }
            >
              {props.children}
            </TouchableOpacity>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function EmptyScreen() {
  return <View style={{ flex: 1, backgroundColor: COLORS.background }} />;
}

// ── Root Navigator ───────────────────────────────────────────────────────────
export function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashIcon}>🎓</Text>
        <Text style={styles.splashTitle}>CampusEvents AI</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      ) : user.role === 'admin' ? (
        <AdminStack />
      ) : (
        <StudentTabs />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    gap: 16,
  },
  splashIcon: { fontSize: 64 },
  splashTitle: { fontSize: 28, fontWeight: '800', color: '#fff' },
});
