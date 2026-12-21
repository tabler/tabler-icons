/** @jsxImportSource hono/jsx */
import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { css, Style } from 'hono/css';
import type { Child } from 'hono/jsx';
import { IconAlarm, IconAccessible, IconAccessibleFilled } from './src/tabler-icons-hono';

// Server rendering: Hono turns the element into an HTML string.
const render = (element: Child) => {
  const container = document.createElement('div');
  container.innerHTML = String(element);
  return { container, html: String(element) };
};

describe('Hono Icon component, rendered to a string', () => {
  it('renders opt-in motion metadata without inline scripts', () => {
    const { html } = render(
      <IconAlarm motion={{ trigger: 'click', preset: 'spin', speed: 0.5 }} />,
    );
    expect(html).toContain('data-tabler-icon="alarm"');
    expect(html).toContain('data-animate="click"');
    expect(html).toContain('data-motion-preset="spin"');
    expect(html).toContain('data-motion-speed="0.5"');
    expect(html).not.toContain('<script');
    expect(render(<IconAlarm />).html).not.toContain('data-animate');
    expect(render(<IconAlarm animate="legacy" />).html).toContain('animate="legacy"');
  });

  it('should render icon component', () => {
    const { container } = render(<IconAccessible />);
    expect(container.getElementsByTagName('svg').length).toBeGreaterThan(0);
  });

  it('should update svg attributes when there are props passed to the component', () => {
    const { container } = render(<IconAccessible size={48} color={'red'} stroke={4} />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.getAttribute('width')).toBe('48');
    expect(svg.getAttribute('height')).toBe('48');
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke')).toBe('red');
    // what `currentColor` resolves to in the nodes that use it as their fill
    expect(svg.getAttribute('color')).toBe('red');
    expect(svg.getAttribute('stroke-width')).toBe('4');
  });

  it('should update svg attributes when there are props passed to the filled version of component', () => {
    const { container } = render(<IconAccessibleFilled size={48} color={'red'} />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.getAttribute('width')).toBe('48');
    expect(svg.getAttribute('fill')).toBe('red');
    // what `currentColor` resolves to in the nodes that use it as their fill
    expect(svg.getAttribute('color')).toBe('red');
    expect(svg.getAttribute('stroke')).toBe('none');
    expect(svg.getAttribute('stroke-width')).toBe(null);
  });

  it('should apply classes passed as class and className', () => {
    const { container } = render(<IconAccessible class="from-class" className="from-class-name" />);

    expect(container.firstChild).toHaveClass('from-class');
    expect(container.firstChild).toHaveClass('from-class-name');
    expect(container.firstChild).toHaveClass('tabler-icon');
    expect(container.firstChild).toHaveClass('tabler-icon-accessible');
  });

  it('should accept a class made with hono/css', async () => {
    const red = css`
      color: red;
    `;
    const app = new Hono();
    app.get('/', (c) =>
      c.html(
        <div>
          <Style />
          <IconAccessible class={red} className="plain" />
        </div>,
      ),
    );

    const html = await (await app.request('/')).text();
    const [, classNames = ''] = html.match(/<svg[^>]* class="([^"]*)"/) ?? [];
    const cssClass = classNames.split(' ').find((name) => /^css-\d+$/.test(name));

    expect(classNames.split(' ')).toEqual(
      expect.arrayContaining(['tabler-icon', 'tabler-icon-accessible', 'plain']),
    );
    // the generated class is on the icon and its rule is in the page
    expect(cssClass).toBeDefined();
    expect(html).toContain(`.${cssClass}{color:red}`);
  });

  it('should escape plain classes merged with a hono/css class', async () => {
    const red = css`
      color: red;
    `;
    const html = String(await (<IconAccessible class={red} className={'a"><b x="'} />).toString());

    expect(html).not.toContain('<b ');
    expect(html).toContain('a&quot;&gt;&lt;b x=&quot;');
  });

  it('should add a style attribute to the element', () => {
    const { container } = render(<IconAccessible style={{ color: 'red' }} />);

    expect(container.getElementsByTagName('svg')[0].getAttribute('style')).toBe('color:red');
  });

  it('should forward other attributes to the svg', () => {
    const { container } = render(<IconAccessible aria-hidden="true" data-testid="icon" />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('data-testid')).toBe('icon');
  });

  it('should add an escaped title element to the svg', () => {
    const { container, html } = render(<IconAccessible title="Accessible <Icon>" />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(html).toContain('<title>Accessible &lt;Icon&gt;</title>');
    expect(svg.firstElementChild?.tagName.toLowerCase()).toBe('title');
    expect(svg.firstElementChild).toHaveTextContent('Accessible <Icon>');
  });

  it('should render children after the icon paths', () => {
    const { container } = render(
      <IconAccessible>
        <circle cx="12" cy="12" r="1" />
      </IconAccessible>,
    );
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.lastElementChild?.tagName.toLowerCase()).toBe('circle');
  });

  it('should render in a Hono route', async () => {
    const app = new Hono();
    app.get('/', (c) =>
      c.html(
        <main>
          <IconAccessible size={32} />
        </main>,
      ),
    );

    const response = await app.request('/');
    const body = await response.text();

    expect(response.headers.get('content-type')).toContain('text/html');
    expect(body).toContain('<main><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"');
    expect(body).toContain('class="tabler-icon tabler-icon-accessible"');
  });

  it('should match snapshot', () => {
    const { container } = render(<IconAccessible />);
    expect(container.innerHTML).toMatchInlineSnapshot(`
      <svg xmlns="http://www.w3.org/2000/svg"
           width="24"
           height="24"
           viewbox="0 0 24 24"
           fill="none"
           stroke="currentColor"
           stroke-width="2"
           stroke-linecap="round"
           stroke-linejoin="round"
           class="tabler-icon tabler-icon-accessible"
      >
        <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0">
        </path>
        <path d="M10 16.5l2 -3l2 3m-2 -3v-2l3 -1m-6 0l3 1">
        </path>
        <path d="M11.5 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0"
              fill="currentColor"
        >
        </path>
      </svg>
    `);
  });
});
