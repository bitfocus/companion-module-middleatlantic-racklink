/** Variable id, name and the device setting it shows */
const SETTINGS = [
	['model', 'Model', 'model'],
	['outlet_count', 'Outlet Count', 'outletCount'],
	['device_name', 'Device Name', 'deviceName'],
	['device_description', 'Device Description', 'deviceDesc'],
	['device_location', 'Device Location', 'devLocation'],
	['sequence_powerup', 'Sequence on Power Up', 'sequenceOnPwrUp'],
	['firmware', 'Firmware Version', 'firmware'],
]

export const VARIABLES = Object.fromEntries(SETTINGS.map(([id, name]) => [id, { name }]))

export const getVariableValues = (settings) =>
	Object.fromEntries(SETTINGS.map(([id, , setting]) => [id, settings[setting]]))
