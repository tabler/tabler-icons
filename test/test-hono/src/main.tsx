import { render } from 'hono/jsx/dom';
import { App } from './app';
import './index.css';

render(<App />, document.getElementById('app') as HTMLElement);
