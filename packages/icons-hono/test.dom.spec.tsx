/** @jsxImportSource hono/jsx/dom */
import { describe, it, expect, afterEach } from 'vitest';
import { render as renderDom, useState } from 'hono/jsx/dom';
import { css, Style } from 'hono/css';
import type { Child } from 'hono/jsx';
import { IconAccessible, IconAccessibleFilled } from './src/tabler-icons-hono';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

// Hono's client renderer applies updates asynchronously.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const render = async (element: Child) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  renderDom(element, container);
  await flush();
  return { container };
};

describe('Hono Icon component, rendered with hono/jsx/dom', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should render svg elements in the svg namespace', async () => {
    const { container } = await render(<IconAccessible />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.namespaceURI).toBe(SVG_NAMESPACE);
    expect(svg.firstElementChild?.namespaceURI).toBe(SVG_NAMESPACE);
    expect(svg.getElementsByTagName('path').length).toBe(3);
  });

  it('should update svg attributes when there are props passed to the component', async () => {
    const { container } = await render(<IconAccessible size={48} color={'red'} stroke={4} />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.getAttribute('width')).toBe('48');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('stroke')).toBe('red');
    // what `currentColor` resolves to in the nodes that use it as their fill
    expect(svg.getAttribute('color')).toBe('red');
    expect(svg.getAttribute('stroke-width')).toBe('4');
    expect(svg.getAttribute('stroke-linecap')).toBe('round');
  });

  it('should render the filled version of component', async () => {
    const { container } = await render(<IconAccessibleFilled color={'red'} />);
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg.getAttribute('fill')).toBe('red');

    // what `currentColor` resolves to in the nodes that use it as their fill

    expect(svg.getAttribute('color')).toBe('red');
    expect(svg.getAttribute('stroke')).toBe('none');
  });

  it('should apply classes, style and title', async () => {
    const { container } = await render(
      <IconAccessible class="test-class" style={{ color: 'red' }} title="Accessible Icon" />,
    );
    const svg = container.getElementsByTagName('svg')[0];

    expect(svg).toHaveClass('tabler-icon', 'tabler-icon-accessible', 'test-class');
    expect(svg).toHaveStyle('color: rgb(255, 0, 0)');
    expect(svg.firstElementChild).toHaveTextContent('Accessible Icon');
  });

  it('should accept a class made with hono/css', async () => {
    const red = css`
      color: red;
    `;
    const { container } = await render(
      <div>
        <Style />
        <IconAccessible class={red} />
      </div>,
    );
    const svg = container.getElementsByTagName('svg')[0];
    const [cssClass = ''] = svg.getAttribute('class')?.match(/css-\d+/) ?? [];
    const { sheet } = container.getElementsByTagName('style')[0];

    expect(svg).toHaveClass('tabler-icon', 'tabler-icon-accessible');
    // the generated class is on the icon and its rule is in the style sheet
    expect(cssClass).not.toBe('');
    expect([...(sheet?.cssRules ?? [])].map((rule) => rule.cssText).join('')).toContain(
      `.${cssClass}`,
    );
  });

  it('should update when state changes', async () => {
    const Toggle = () => {
      const [active, setActive] = useState(false);
      return (
        <button type="button" onClick={() => setActive(!active)}>
          {active ? <IconAccessibleFilled /> : <IconAccessible size={active ? 24 : 32} />}
        </button>
      );
    };

    const { container } = await render(<Toggle />);
    expect(container.querySelector('svg')).toHaveClass('tabler-icon-accessible');
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('32');

    container.querySelector('button')?.click();
    await flush();

    expect(container.querySelector('svg')).toHaveClass('tabler-icon-accessible-filled');
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('24');
  });
});
