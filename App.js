import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from 'react-native';

const MODEL = [99.65, 7.97, 0.91, 15.16, 4.03]; // from Colab
const KWH = 30; // battery size of demo car

// Sample electricity price per unit at each hour
const tariff = h => (h >= 22 || h < 6 ? 6 : h >= 18 ? 10 : 8);

const Btn = ({ title, onPress }) => (
  <TouchableOpacity style={s.btn} onPress={onPress}>
    <Text style={s.btnText}>{title}</Text>
  </TouchableOpacity>
);

function Step({ label, value, set, by = 1, min = 0, max = 100 }) {
  return (
    <View style={s.row}>
      <Text style={s.text}>{label}: {value}</Text>
      <View style={s.buttons}>
        <Btn title="−" onPress={() => set(Math.max(min, value - by))} />
        <Btn title="+" onPress={() => set(Math.min(max, value + by))} />
      </View>
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState('Range');
  const [soc, setSoc] = useState(40);
  const [speed, setSpeed] = useState(50);
  const [temp, setTemp] = useState(30);
  const [ac, setAc] = useState(1);
  const [people, setPeople] = useState(2);
  const [target, setTarget] = useState(80);
  const [ready, setReady] = useState(7);
  const [cycles, setCycles] = useState(300);
  const [fast, setFast] = useState(30);
  const [batTemp, setBatTemp] = useState(32);
  const [km, setKm] = useState(1000);

  // Battery health: a simple demo rule
  const health = Math.round(100 - cycles * 0.015 - fast * 0.05);

  // Range
  const x = [1, speed ** 2 / 1000, Math.abs(temp - 25), ac, people];
  const wh = x.reduce((sum, v, i) => sum + v * MODEL[i], 0);
  const range = Math.round((KWH * 1000 * (soc / 100) * (health / 100)) / wh);

  // Charging with a 3.3 kW home charger (10% extra for losses)
  const power = 3.3;
  const energy = (Math.max(0, target - soc) / 100) * KWH * (health / 100) * 1.1;
  const hours = Math.ceil(energy / power);
  const now = (new Date().getHours() + 1) % 24;
  const span = (ready - now + 24) % 24 || 24;
  const cost = start => {
    let total = 0;
    for (let i = 0; i < hours; i++) {
      total += tariff((start + i) % 24) * Math.min(power, energy - i * power);
    }
    return total;
  };
  let best = now;
  for (let d = 0; d <= span - hours; d++) {
    if (cost((now + d) % 24) < cost(best)) best = (now + d) % 24;
  }

  // Monthly saving compared with petrol
  const saving = Math.round(km * (100 / 15) - km * (wh / 1000) * 8);

  const screens = {
    Range: (
      <View>
        <Text style={s.big}>{range} km</Text>
        <Text style={s.text}>Estimated range</Text>
        <Step label="Battery %" value={soc} set={setSoc} by={5} />
        <Step label="Speed km/h" value={speed} set={setSpeed} by={5} min={20} max={110} />
        <Step label="Outside °C" value={temp} set={setTemp} min={10} max={45} />
        <Step label="AC (0 off, 1 on)" value={ac} set={setAc} max={1} />
        <Step label="People" value={people} set={setPeople} min={1} max={5} />
      </View>
    ),
    Charge: (
      <View>
        <Text style={s.big}>
          {hours === 0 ? 'No charge needed' : hours > span ? 'Plug in now' : `Start at ${best}:00`}
        </Text>
        <Text style={s.text}>
          {hours > span ? 'Target cannot be reached in time' : `${hours} h · about ₹${Math.round(cost(best))} · saves ₹${Math.round(cost(now) - cost(best))}`}
        </Text>
        <Step label="Target %" value={target} set={setTarget} by={5} min={20} />
        <Step label="Ready by (hour)" value={ready} set={setReady} max={23} />
        <Btn title="Find chargers near me" onPress={() => Linking.openURL('https://www.google.com/maps/search/EV+charging+station+near+me')} />
      </View>
    ),
    Battery: (
      <View>
        <Text style={s.big}>{health}% health</Text>
        <Text style={s.text}>{fast > 50 ? 'Use slow charging more often' : 'Charging habits look reasonable'}</Text>
        <Step label="Charge cycles" value={cycles} set={setCycles} by={50} max={2000} />
        <Step label="Fast charging %" value={fast} set={setFast} by={10} />
      </View>
    ),
    Safety: (
      <View>
        <Text style={s.big}>
          {batTemp >= 60 ? '🔴 DANGER' : batTemp >= 45 ? '🟠 WARNING' : '🟢 NORMAL'}
        </Text>
        <Text style={s.text}>
          {batTemp >= 60 ? 'Get everyone out, move away and call for help' : batTemp >= 45 ? 'Stop charging and let the battery cool' : 'Battery temperature is fine'}
        </Text>
        <Step label="Battery °C (simulated)" value={batTemp} set={setBatTemp} by={4} max={90} />
        <Btn title="Call 112" onPress={() => Linking.openURL('tel:112')} />
      </View>
    ),
    Save: (
      <View>
        <Text style={s.big}>₹{saving} / month</Text>
        <Text style={s.text}>Saved against petrol (₹100 per litre, 15 km per litre, ₹8 per unit)</Text>
        <Step label="km per month" value={km} set={setKm} by={100} max={5000} />
      </View>
    ),
  };

  return (
    <View style={s.page}>
      <Text style={s.title}>⚡ EV Pulse</Text>
      <ScrollView>{screens[tab]}</ScrollView>
      <View style={s.tabs}>
        {Object.keys(screens).map(name => (
          <TouchableOpacity key={name} onPress={() => setTab(name)}>
            <Text style={[s.tab, tab === name && s.active]}>{name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0b1120', padding: 16, paddingTop: 50, paddingBottom: 50 },
  title: { color: '#22d3ee', fontSize: 26, fontWeight: 'bold', marginBottom: 12 },
  big: { color: 'white', fontSize: 34, fontWeight: 'bold' },
  text: { color: '#cbd5e1', fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  buttons: { flexDirection: 'row' },
  btn: { backgroundColor: '#0891b2', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18, marginLeft: 8, marginTop: 6, alignItems: 'center' },
  btnText: { color: 'white', fontSize: 18 },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12 },
  tab: { color: '#94a3b8', fontSize: 15, padding: 4 },
  active: { color: '#22d3ee', fontWeight: 'bold' },
});