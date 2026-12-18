/**
 * Returns the relative luminance of an sRGB colour string (hex or rgb()).
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
function relativeLuminance(color: string): number {
	let r: number;
	let g: number;
	let b: number;

	const hex = color.trim();
	if (hex.startsWith("#")) {
		const full =
			hex.length === 4
				? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
				: hex;
		r = parseInt(full.slice(1, 3), 16) / 255;
		g = parseInt(full.slice(3, 5), 16) / 255;
		b = parseInt(full.slice(5, 7), 16) / 255;
	} else {
		const match = hex.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
		if (!match) throw new Error(`Unsupported color format: ${color}`);
		r = parseInt(match[1], 10) / 255;
		g = parseInt(match[2], 10) / 255;
		b = parseInt(match[3], 10) / 255;
	}

	const linearize = (c: number) =>
		c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

	return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/**
 * Computes the WCAG 2.1 contrast ratio between two colours.
 * Returns a value in the range [1, 21].
 */
export function contrastRatio(fg: string, bg: string): number {
	const l1 = relativeLuminance(fg);
	const l2 = relativeLuminance(bg);
	const lighter = Math.max(l1, l2);
	const darker = Math.min(l1, l2);
	return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns true when the contrast ratio meets WCAG 2.1 AA.
 * Normal text requires 4.5 : 1; large text requires 3 : 1.
 */
export function meetsAA(fg: string, bg: string, largeText = false): boolean {
	const threshold = largeText ? 3 : 4.5;
	return contrastRatio(fg, bg) >= threshold;
}
