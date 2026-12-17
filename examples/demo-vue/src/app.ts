// Load the glasses plugin before the app starts: on iOS it hooks the app delegate's openURL,
// which Meta AI uses to come back after registration and permission requests.
import '@franciscodlxdev/nativescript-meta-glasses';
import { createApp } from 'nativescript-vue';
import Home from './components/Home.vue';

createApp(Home).start();
