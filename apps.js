// App.js
// Orange-themed Giveaway Mobile App (React Native / Expo)
// Single-file example for prototype / developer handoff

import React, { useState, useEffect, createContext, useContext } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Switch,
  Alert,
  ScrollView,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Context to hold giveaways and users
const AppContext = createContext();

// Helper: generate id
const uid = () => Math.random().toString(36).slice(2, 9);

// Sample demo user (current logged-in user)
const demoUser = {
  id: 'u_demo',
  name: 'you',
  followers: 125,
  hasProBadge: true,
  holdsProNft: true,
};

// initial sample giveaways
const initialGiveaways = [
  {
    id: uid(),
    title: 'Win an Apple Watch!',
    prizeAmount: 100,
    winnersCount: 1,
    totalPayment: 100,
    creatorId: 'u_demo',
    createdAt: Date.now() - 1000 * 60 * 60 * 2,
    drawEndsAt: Date.now() + 1000 * 60 * 60 * 22,
    isDrawn: false,
    entries: [],
  },
  {
    id: uid(),
    title: 'MacBook Pro Giveaway',
    prizeAmount: 500,
    winnersCount: 3,
    totalPayment: 1500,
    creatorId: 'u_2',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
    drawEndsAt: Date.now() - 1000 * 60 * 60 * 24 * 6, // already ended
    isDrawn: true,
    entries: ['u_3', 'u_4', 'u_5'],
  },
];

function useAppStateProvider() {
  const [user] = useState(demoUser);
  const [giveaways, setGiveaways] = useState(initialGiveaways);

  // create giveaway
  const createGiveaway = ({ title, prizeAmount, winnersCount, drawLengthHours }) => {
    const totalPayment = prizeAmount * winnersCount;
    const now = Date.now();
    const newG = {
      id: uid(),
      title,
      prizeAmount,
      winnersCount,
      totalPayment,
      creatorId: user.id,
      createdAt: now,
      drawEndsAt: now + drawLengthHours * 60 * 60 * 1000,
      isDrawn: false,
      entries: [],
    };

    setGiveaways((g) => [newG, ...g]);
  };

  // enter giveaway
  const enterGiveaway = (giveawayId) => {
    setGiveaways((prev) =>
      prev.map((g) => {
        if (g.id !== giveawayId) return g;
        // prevent duplicate entries
        if (g.entries.includes(user.id)) return g;
        return { ...g, entries: [...g.entries, user.id] };
      })
    );
  };

  // run draws for any ended giveaways (synchronous demo function)
  const runDueDraws = () => {
    setGiveaways((prev) =>
      prev.map((g) => {
        if (g.isDrawn) return g;
        if (Date.now() >= g.drawEndsAt) {
          // pick winners (random sampling from entries)
          const pool = [...g.entries];
          const count = Math.min(g.winnersCount, pool.length);
          const winners = [];
          for (let i = 0; i < count; i++) {
            const idx = Math.floor(Math.random() * pool.length);
            winners.push(pool[idx]);
            pool.splice(idx, 1);
          }
          return { ...g, isDrawn: true, winners };
        }
        return g;
      })
    );
  };

  useEffect(() => {
    // simple interval to automatically run draws in the demo (every 10s)
    const t = setInterval(() => {
      runDueDraws();
    }, 10000);
    return () => clearInterval(t);
  }, []);

  return {
    user,
    giveaways,
    createGiveaway,
    enterGiveaway,
    runDueDraws,
    setGiveaways,
  };
}

// Screens
function HomeScreen() {
  const { giveaways, enterGiveaway, user } = useContext(AppContext);

  const renderItem = ({ item }) => {
    const eligible =
      user.followers >= 10 && user.followers <= 1000000 && user.hasProBadge && user.holdsProNft;
    const isActive = Date.now() < item.drawEndsAt && !item.isDrawn;
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.small}>${item.prizeAmount} • {item.winnersCount} winner(s)</Text>
        <Text style={styles.small}>Total payment: ${item.totalPayment}</Text>
        <Text style={styles.small}>Status: {item.isDrawn ? 'Drawn' : isActive ? 'Active' : 'Ended'}</Text>
        <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center' }}>
          <TouchableOpacity
            style={[styles.btn, { marginRight: 8 }]}
            onPress={() => {
              if (!eligible) {
                Alert.alert('Not eligible', 'You do not meet the eligibility requirements to enter.');
                return;
              }
              enterGiveaway(item.id);
              Alert.alert('Entered', 'You have been entered into the giveaway.');
            }}
          >
            <Text style={styles.btnText}>Enter</Text>
          </TouchableOpacity>
          <Text style={styles.small}>{item.entries.length} entries</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.screenTitle}>#Giveaway</Text>
      <FlatList
        data={giveaways}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 120 }}
      />
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

function CreateScreen() {
  const { createGiveaway, user } = useContext(AppContext);
  const [title, setTitle] = useState('');
  const [prizeAmount, setPrizeAmount] = useState('');
  const [winnersCount, setWinnersCount] = useState('1');
  const [drawLength, setDrawLength] = useState('24');

  const onPost = () => {
    // basic validation: eligibility
    if (!(user.followers >= 10 && user.followers <= 1000000)) {
      Alert.alert('Ineligible followers', 'Followers must be between 10 and 1,000,000');
      return;
    }
    if (!user.hasProBadge) {
      Alert.alert('Pro Badge required', 'You must have Farcaster Pro Badge');
      return;
    }
    if (!user.holdsProNft) {
      Alert.alert('Pro NFT required', 'You must hold a Pro NFT');
      return;
    }
    if (!title || !prizeAmount || !winnersCount) {
      Alert.alert('Missing fields', 'Please fill title, prize amount and winners count');
      return;
    }

    createGiveaway({
      title,
      prizeAmount: Number(prizeAmount),
      winnersCount: Number(winnersCount),
      drawLengthHours: Number(drawLength),
    });

    Alert.alert('Posted', 'Your giveaway has been posted to your home feed.');
    // reset
    setTitle('');
    setPrizeAmount('');
    setWinnersCount('1');
    setDrawLength('24');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.screenTitle}>Create Giveaway</Text>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }}>
        <View style={styles.formCard}>
          <Text style={styles.label}>Title</Text>
          <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholder="Win an iPhone" />

          <Text style={styles.label}>Prize amount (USD)</Text>
          <TextInput
            value={prizeAmount}
            onChangeText={setPrizeAmount}
            style={styles.input}
            placeholder="100"
            keyboardType="numeric"
          />

          <Text style={styles.label}>Winners count</Text>
          <TextInput value={winnersCount} onChangeText={setWinnersCount} style={styles.input} keyboardType="numeric" />

          <Text style={styles.label}>Draw length (hours)</Text>
          <TextInput value={drawLength} onChangeText={setDrawLength} style={styles.input} keyboardType="numeric" />

          <View style={{ marginTop: 12 }}>
            <Text style={styles.smallBold}>Eligibility</Text>
            <Text style={styles.small}>• Followers must be 10 to 1,000,000</Text>
            <Text style={styles.small}>• Must be Farcaster Pro Badge user</Text>
            <Text style={styles.small}>• Must hold Pro NFT</Text>
          </View>

          <TouchableOpacity style={[styles.btn, { marginTop: 18 }]} onPress={onPost}>
            <Text style={styles.btnText}>Post Giveaway</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function HistoryScreen() {
  const { giveaways } = useContext(AppContext);
  const myGiveaways = giveaways.filter((g) => g.creatorId === demoUser.id);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.screenTitle}>Giveaway History</Text>
      <FlatList
        data={myGiveaways}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.small}>${item.prizeAmount} • {item.winnersCount} winner(s)</Text>
            <Text style={styles.small}>Total payment: ${item.totalPayment}</Text>
            <Text style={styles.small}>Status: {item.isDrawn ? 'Drawn' : 'Active'}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function LeaderboardScreen() {
  const { giveaways } = useContext(AppContext);

  // compute total fund drawn and total winners
  const totalFund = giveaways.reduce((s, g) => s + (g.totalPayment || 0), 0);
  const totalWinnerCount = giveaways.reduce((s, g) => s + (g.winners ? g.winners.length : 0), 0);

  // top users by total giveaway amount
  const byUser = {};
  giveaways.forEach((g) => {
    byUser[g.creatorId] = (byUser[g.creatorId] || 0) + (g.totalPayment || 0);
  });
  const leaderboard = Object.entries(byUser)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => b.amount - a.amount);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.screenTitle}>Leaderboard</Text>
      <View style={styles.metricCard}>
        <Text style={styles.metricLabel}>Total Fund Drawn</Text>
        <Text style={styles.metricValue}>${totalFund}</Text>
      </View>
      <View style={styles.metricCard}>
        <Text style={styles.metricLabel}>Total Winner Count</Text>
        <Text style={styles.metricValue}>{totalWinnerCount}</Text>
      </View>

      <Text style={[styles.smallBold, { marginTop: 12 }]}>Top Users</Text>
      {leaderboard.map((u, idx) => (
        <View key={u.id} style={styles.leaderItem}>
          <Text style={styles.leaderRank}>{idx + 1}.</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.leaderName}>{u.id}</Text>
            <Text style={styles.small}>${u.amount}</Text>
          </View>
        </View>
      ))}
    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator();

export default function App() {
  const state = useAppStateProvider();

  return (
    <AppContext.Provider value={state}>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarStyle: styles.tabBar,
            tabBarActiveTintColor: '#fff',
            tabBarInactiveTintColor: '#ffd0a8',
            tabBarIcon: ({ color, size }) => {
              let iconName = 'home';
              if (route.name === 'Home') iconName = 'home';
              if (route.name === 'Create') iconName = 'add-circle';
              if (route.name === 'History') iconName = 'time';
              if (route.name === 'Leaderboard') iconName = 'trophy';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarLabelStyle: { fontSize: 12 },
            tabBarShowLabel: true,
            tabBarActiveBackgroundColor: '#ff7a00',
          })}
        >
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Create" component={CreateScreen} />
          <Tab.Screen name="History" component={HistoryScreen} />
          <Tab.Screen name="Leaderboard" component={LeaderboardScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </AppContext.Provider>
  );
}

// Styles (orange theme)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff7f0',
    alignItems: 'center',
    paddingTop: 20,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ff6a00',
    marginBottom: 12,
  },
  card: {
    width: '92%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginVertical: 8,
    elevation: 3,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
  small: { color: '#666', marginTop: 6 },
  smallBold: { color: '#333', fontWeight: '700' },
  btn: {
    backgroundColor: '#ff7a00',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  input: {
    width: 280,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ffd0a8',
  },
  formCard: {
    width: '96%',
    backgroundColor: '#fff3ea',
    padding: 16,
    borderRadius: 14,
    alignItems: 'flex-start',
    marginTop: 10,
  },
  label: { color: '#aa5a00', fontWeight: '700', marginTop: 8 },
  metricCard: {
    width: '92%',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginVertical: 6,
  },
  metricLabel: { color: '#666' },
  metricValue: { fontSize: 20, fontWeight: '800', color: '#ff6a00' },
  leaderItem: { width: '92%', flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#fff', borderRadius: 10, marginTop: 8 },
  leaderRank: { fontSize: 18, fontWeight: '800', width: 30, color: '#ff7a00' },
  leaderName: { fontWeight: '700' },
  tabBar: {
    height: 64,
    paddingBottom: 6,
    paddingTop: 6,
    backgroundColor: '#ff7a00',
  },
});
