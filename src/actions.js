import { MAX_OUTLETS } from './config.js'

const DEFAULT_OUTLET_COUNT = 8

export function getActions(instance) {
	const outlet = { type: 'number', id: 'outlet', label: 'Outlet', default: 1, min: 1, max: MAX_OUTLETS }
	const switchAll = async (on) => {
		const count = instance.device?.outletCount ?? DEFAULT_OUTLET_COUNT
		await Promise.all(Array.from({ length: count }, (_, i) => instance.device?.switchOutlet(i + 1, on)))
	}
	return {
		outlet_on: {
			name: 'Turn Outlet On',
			options: [outlet],
			callback: ({ options }) => instance.device?.switchOutlet(options.outlet, true),
		},
		outlet_off: {
			name: 'Turn Outlet Off',
			options: [outlet],
			callback: ({ options }) => instance.device?.switchOutlet(options.outlet, false),
		},
		outlet_all_on: { name: 'Turn All Outlets On', options: [], callback: () => switchAll(true) },
		outlet_all_off: { name: 'Turn All Outlets Off', options: [], callback: () => switchAll(false) },
	}
}
