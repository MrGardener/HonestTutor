import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { openKV } from './data/db';
import { Repo } from './data/repo';
import { App } from './ui/App';
import './ui/theme.css';

async function start() {
  const repo = new Repo(await openKV());
  const settings = await repo.getSettings();
  document.documentElement.dataset.scale = settings.textScale;
  render(<App repo={repo} initialSettings={settings} />, document.getElementById('app')!);
}

registerSW({ immediate: true });
start();
