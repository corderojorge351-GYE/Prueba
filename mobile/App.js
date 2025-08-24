// mobile/App.js
import * as React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './screens/Login';
import Tasks from './screens/Tasks';
import TaskDetail from './screens/TaskDetail';
import AdminTasks from './screens/AdminTasks';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#ffffff' },
          headerShadowVisible: true,
          headerTitleStyle: { fontWeight: '700' }
        }}
      >
        <Stack.Screen name="Login" component={Login} options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="Tasks" component={Tasks} options={{ title: 'Mis tareas' }} />
        <Stack.Screen name="TaskDetail" component={TaskDetail} options={{ title: 'Detalle' }} />
        <Stack.Screen name="AdminTasks" component={AdminTasks} options={{ title: 'Panel Admin' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
