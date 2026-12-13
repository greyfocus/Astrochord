import { mount } from 'svelte';
import App from '$ui/App.svelte';

const target = document.getElementById('app');

if (target === null) {
  throw new Error('Missing #app element');
}

mount(App, {
  target,
  props: {
    connectAudio: () => Promise.reject(new Error('Sound is wired in the next task')),
  },
});
