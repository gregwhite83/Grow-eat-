// TEMPORARY diagnostic entry: shows startup errors on screen instead of hanging.
// Remove once the Android startup problem is fixed (then set "main" back to "expo-router/entry").
import '@expo/metro-runtime';
import { App } from 'expo-router/build/qualified-entry';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';
import * as SplashScreen from 'expo-splash-screen';
import { Component, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { initSentry, reportError } from './src/lib/sentry';

initSentry();

const log = [];
const listeners = new Set();
function note(line) {
  log.push(`${new Date().toISOString().slice(11, 19)} ${line}`.slice(0, 1500));
  setTimeout(() => listeners.forEach((l) => l()), 0);
}
// Breadcrumbs from screens: global.__step('name') records each step once.
const seenSteps = new Set();
global.__step = (name) => {
  if (seenSteps.has(name)) return;
  seenSteps.add(name);
  note('step: ' + name);
};
const fmt = (a) => (a instanceof Error ? `${a.message}\n${a.stack}` : typeof a === 'string' ? a : JSON.stringify(a));

const origError = console.error;
console.error = (...args) => {
  note('console.error: ' + args.map(fmt).join(' '));
  origError(...args);
};
const origWarn = console.warn;
console.warn = (...args) => {
  note('console.warn: ' + args.map(fmt).join(' '));
  origWarn(...args);
};
if (global.ErrorUtils) {
  const prev = global.ErrorUtils.getGlobalHandler();
  global.ErrorUtils.setGlobalHandler((e, fatal) => {
    note(`${fatal ? 'FATAL' : 'error'}: ${fmt(e)}`);
    reportError(e);
    SplashScreen.hideAsync().catch(() => {});
    if (!fatal) prev?.(e, fatal);
  });
}
note('entry loaded');
let appReady = false;
global.__growEatReady = () => {
  appReady = true;
  note('app ready');
};

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    note('render error: ' + fmt(error));
    reportError(error);
    SplashScreen.hideAsync().catch(() => {});
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

function Report({ title }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#fff', paddingTop: 48 }}>
      <Text style={{ fontSize: 18, fontWeight: '700', padding: 16, color: '#b00' }}>{title}</Text>
      <Text style={{ paddingHorizontal: 16, color: '#333' }}>Please screenshot this and send it to Claude.</Text>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text selectable style={{ fontSize: 12, color: '#000' }}>
          {log.join('\n\n') || '(nothing logged)'}
        </Text>
      </ScrollView>
    </View>
  );
}

/** Always-visible strip: a ticking counter (proves JavaScript is alive) and the last steps. */
function Strip() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(i);
  }, []);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', padding: 8, paddingBottom: 40 }}>
      <Text style={{ color: '#ff0', fontSize: 12, fontWeight: '700' }}>Test build · alive {tick}s</Text>
      <Text style={{ color: '#fff', fontSize: 11 }}>{log.slice(-8).join('\n')}</Text>
    </View>
  );
}

function DebugRoot(props) {
  const [, force] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    // Hide Expo Go's loading screen early so we can see what the app is doing.
    const early = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 1500);
    const l = () => force((n) => n + 1);
    listeners.add(l);
    note('root mounted');
    const t = setTimeout(() => {
      if (appReady) return;
      note('still not ready after 10s');
      setTimedOut(true);
      SplashScreen.hideAsync().catch(() => {});
    }, 10000);
    return () => {
      clearTimeout(t);
      clearTimeout(early);
      listeners.delete(l);
    };
  }, []);
  const failed = log.some((l) => / (FATAL|error|render error): /.test(l));
  return (
    <View style={{ flex: 1 }}>
      <Boundary>
        <App {...props} />
      </Boundary>
      <Strip />
      {(failed || timedOut) && <Report title={failed ? 'Grow eat hit an error' : 'Grow eat is stuck loading'} />}
    </View>
  );
}

renderRootComponent(DebugRoot);
