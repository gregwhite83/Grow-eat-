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
  listeners.forEach((l) => l());
}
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

function DebugRoot(props) {
  const [, force] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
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
      listeners.delete(l);
    };
  }, []);
  const failed = log.some((l) => / (FATAL|error|render error): /.test(l));
  return (
    <View style={{ flex: 1 }}>
      <Boundary>
        <App {...props} />
      </Boundary>
      {(failed || timedOut) && <Report title={failed ? 'Grow eat hit an error' : 'Grow eat is stuck loading'} />}
    </View>
  );
}

renderRootComponent(DebugRoot);
