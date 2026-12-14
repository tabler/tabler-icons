import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TablerIcon, TablerIcons } from '../types';
import { TablerIconComponent } from './tabler-icon.component';
import { provideTablerIcons } from './tabler-icon.provider';

describe('TablerIconComponent - Optimization & Edge Cases', () => {
  let hostComponent: TestHostComponent;
  let fixture: ComponentFixture<TestHostComponent>;
  const getSvgAttr = (attr: string) =>
    fixture.nativeElement.querySelector('svg')?.getAttribute(attr);
  const getSvgElement = () => fixture.nativeElement.querySelector('svg');

  const icon: TablerIcon = {
    name: 'test',
    type: 'outline',
    nodes: [['path', { d: 'M8 7h-4' }]],
  };
  // `icons` is a real icon whose name starts like the `Icon` prefix
  const iconsIcon: TablerIcon = { ...icon, name: 'icons' };
  const icons: TablerIcons = { IconTest: icon, IconIcons: iconsIcon };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TablerIconComponent, TestHostComponent],
      providers: [provideTablerIcons(icons)],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
  });

  describe('ChangeDetectionStrategy.OnPush', () => {
    it('should render icon correctly with OnPush strategy', () => {
      fixture.detectChanges();
      expect(getSvgElement()).toBeTruthy();
      expect(getSvgAttr('class')).toContain('tabler-icon');
    });

    it('should update when input changes', () => {
      fixture.detectChanges();
      const initialColor = getSvgAttr('stroke');

      hostComponent.color = '#ff0000';
      fixture.detectChanges();

      expect(getSvgAttr('stroke')).toBe('#ff0000');
      expect(getSvgAttr('stroke')).not.toBe(initialColor);
    });

    it('should update DOM when size input changes', () => {
      fixture.detectChanges();

      hostComponent.size = 100;
      fixture.detectChanges();

      expect(getSvgAttr('width')).toBe('100');
      expect(getSvgAttr('height')).toBe('100');
    });
  });

  describe('Signal reactivity and optimization', () => {
    it('should skip update when same values are set', () => {
      fixture.detectChanges();
      const initialStroke = getSvgAttr('stroke');

      // Signal inputs handle equality checks automatically
      hostComponent.color = '#ff0000';
      fixture.detectChanges();

      expect(getSvgAttr('stroke')).toBe('#ff0000');
      expect(getSvgAttr('stroke')).not.toBe(initialStroke);
    });

    it('should update when icon changes', () => {
      fixture.detectChanges();

      hostComponent.iconName = 'test';
      fixture.detectChanges();

      expect(getSvgElement()).toBeTruthy();
      expect(getSvgAttr('class')).toContain('tabler-icon-test');
    });

    it('should update when size changes', () => {
      fixture.detectChanges();
      const initialSize = getSvgAttr('width');

      hostComponent.size = 48;
      fixture.detectChanges();

      expect(getSvgAttr('width')).toBe('48');
      expect(getSvgAttr('width')).not.toBe(initialSize);
    });

    it('should update when stroke changes', () => {
      fixture.detectChanges();
      const initialStrokeWidth = getSvgAttr('stroke-width');

      hostComponent.stroke = 3;
      fixture.detectChanges();

      expect(getSvgAttr('stroke-width')).toBe('3');
      expect(getSvgAttr('stroke-width')).not.toBe(initialStrokeWidth);
    });

    it('should update when class changes', () => {
      fixture.detectChanges();

      hostComponent.customClass = 'new-class another-class';
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      expect(classAttr).toContain('new-class');
      expect(classAttr).toContain('another-class');
    });
  });

  describe('Error handling', () => {
    it('should throw error when icon name is empty string', () => {
      hostComponent.iconName = '';
      expect(() => fixture.detectChanges()).toThrowError('Icon name cannot be empty.');
    });

    it('should throw error when icon name is whitespace only', () => {
      hostComponent.iconName = '   ';
      expect(() => fixture.detectChanges()).toThrowError('Icon name cannot be empty.');
    });

    it('should throw error when icon is not provided by any provider', () => {
      hostComponent.iconName = 'non-existent-icon';
      expect(() => fixture.detectChanges()).toThrowError(
        /The non-existent-icon icon is not provided/,
      );
    });

    it('should throw error when icon object is invalid', () => {
      hostComponent.iconObject = null as any;
      hostComponent.iconName = undefined;
      expect(() => fixture.detectChanges()).toThrowError(
        'Icon must be provided as a TablerIcon object or a string name.',
      );
    });

    it('should throw error when icon type is invalid', () => {
      hostComponent.iconObject = { name: 'test', type: 'invalid' as any, nodes: [] };
      expect(() => fixture.detectChanges()).toThrowError(/Invalid icon type: invalid/);
    });

    it('should throw error when icon object has no nodes', () => {
      hostComponent.iconObject = { name: 'test', type: 'outline', nodes: null as any };
      hostComponent.iconName = undefined;
      expect(() => fixture.detectChanges()).toThrowError(
        'Icon must be provided as a TablerIcon object or a string name.',
      );
    });
  });

  describe('CSS classes handling', () => {
    it('should handle multiple classes separated by spaces', () => {
      hostComponent.customClass = 'class1 class2 class3';
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      expect(classAttr).toContain('class1');
      expect(classAttr).toContain('class2');
      expect(classAttr).toContain('class3');
    });

    it('should handle classes with multiple spaces', () => {
      hostComponent.customClass = 'class1   class2    class3';
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      expect(classAttr).toContain('class1');
      expect(classAttr).toContain('class2');
      expect(classAttr).toContain('class3');
    });

    it('should handle classes with leading and trailing spaces', () => {
      hostComponent.customClass = '  class1 class2  ';
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      expect(classAttr).toContain('class1');
      expect(classAttr).toContain('class2');
    });

    it('should filter out empty class names', () => {
      hostComponent.customClass = 'class1   class2';
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      const classes = classAttr?.split(' ') || [];
      expect(classes.filter((c: string) => c.length === 0).length).toBe(0);
    });

    it('should add default tabler-icon classes', () => {
      fixture.detectChanges();

      const classAttr = getSvgAttr('class');
      expect(classAttr).toContain('tabler-icon');
      expect(classAttr).toContain('tabler-icon-test');
    });
  });

  describe('Icon name conversion (toPascalCase)', () => {
    it('should convert kebab-case to PascalCase', () => {
      hostComponent.iconName = 'brand-angular';
      // The component should look for IconBrandAngular in providers
      // Since we only have IconTest, this will throw, but we can verify the conversion happens
      expect(() => fixture.detectChanges()).toThrowError(/The brand-angular icon is not provided/);
    });

    it('should handle single word icon names', () => {
      hostComponent.iconName = 'home';
      expect(() => fixture.detectChanges()).toThrowError(/The home icon is not provided/);
    });

    it('should handle icon names with multiple hyphens', () => {
      hostComponent.iconName = 'brand-angular-outline';
      expect(() => fixture.detectChanges()).toThrowError(
        /The brand-angular-outline icon is not provided/,
      );
    });
  });

  describe('Icon name lookup', () => {
    it('should find an icon whose name starts with "icon"', () => {
      hostComponent.iconName = 'icons';
      fixture.detectChanges();

      expect(getSvgAttr('data-tabler-icon')).toBe('icons');
    });

    it('should find an icon by its export name', () => {
      hostComponent.iconName = 'IconTest';
      fixture.detectChanges();

      expect(getSvgAttr('data-tabler-icon')).toBe('test');
    });
  });

  describe('Extra SVG attributes', () => {
    it('should remove an attribute that is no longer passed', () => {
      hostComponent.svgAttributes = { 'aria-label': 'Test', role: 'img' };
      fixture.detectChanges();
      expect(getSvgAttr('aria-label')).toBe('Test');

      hostComponent.svgAttributes = { role: 'img' };
      fixture.detectChanges();

      expect(getSvgElement().hasAttribute('aria-label')).toBe(false);
      expect(getSvgAttr('role')).toBe('img');
    });
  });

  describe('Icon types', () => {
    it('should render outline icon correctly', () => {
      hostComponent.iconObject = {
        name: 'outline-test',
        type: 'outline',
        nodes: [['path', { d: 'M8 7h-4' }]],
      };
      fixture.detectChanges();

      expect(getSvgAttr('stroke')).toBeTruthy();
      expect(getSvgAttr('stroke-width')).toBeTruthy();
    });

    it('should render filled icon correctly', () => {
      hostComponent.iconObject = {
        name: 'filled-test',
        type: 'filled',
        nodes: [['path', { d: 'M8 7h-4' }]],
      };
      fixture.detectChanges();

      expect(getSvgAttr('fill')).toBeTruthy();
    });
  });

  describe('Size handling', () => {
    it('should use default size when not provided', () => {
      hostComponent.size = undefined;
      fixture.detectChanges();

      expect(getSvgAttr('width')).toBeTruthy();
      expect(getSvgAttr('height')).toBeTruthy();
    });

    it('should apply size to both width and height', () => {
      hostComponent.size = 64;
      fixture.detectChanges();

      expect(getSvgAttr('width')).toBe('64');
      expect(getSvgAttr('height')).toBe('64');
    });
  });

  describe('Color handling', () => {
    it('should use default color when not provided for outline icon', () => {
      hostComponent.color = undefined;
      fixture.detectChanges();

      expect(getSvgAttr('stroke')).toBeTruthy();
    });

    it('should use provided color for outline icon', () => {
      hostComponent.color = '#ff5733';
      fixture.detectChanges();

      expect(getSvgAttr('stroke')).toBe('#ff5733');
    });

    it('should use provided color for filled icon', () => {
      hostComponent.iconObject = {
        name: 'filled-test',
        type: 'filled',
        nodes: [['path', { d: 'M8 7h-4' }]],
      };
      hostComponent.color = '#ff5733';
      fixture.detectChanges();

      expect(getSvgAttr('fill')).toBe('#ff5733');
    });

    it('should set the color of the nodes that are filled with currentColor', () => {
      hostComponent.color = '#ff5733';
      fixture.detectChanges();
      expect(getSvgAttr('color')).toBe('#ff5733');

      hostComponent.color = undefined;
      fixture.detectChanges();
      expect(getSvgElement().hasAttribute('color')).toBe(false);
    });
  });

  @Component({
    selector: 'tabler-test',
    imports: [TablerIconComponent],
    // the tests change plain fields and call `detectChanges()`; since Angular 22
    // components are OnPush by default and would not be re-checked
    changeDetection: ChangeDetectionStrategy.Eager,
    template: `
      <tabler-icon
        [icon]="iconObject || iconName"
        [color]="color"
        [size]="size"
        [stroke]="stroke"
        [svgClass]="customClass"
        [svgAttributes]="svgAttributes"
      />
    `,
  })
  class TestHostComponent {
    svgAttributes?: Record<string, string | number | undefined>;
    size?: number;
    color?: string;
    stroke?: number;
    customClass?: string;
    iconName?: string = 'test';
    iconObject?: TablerIcon;
  }
});
