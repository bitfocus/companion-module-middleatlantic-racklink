export const MAX_OUTLETS = 48

export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the RackLink',
			width: 12,
			default: '192.168.0.154',
			minLength: 1,
		},
		{
			type: 'textinput',
			id: 'username',
			label: 'Username',
			description: 'Use an administrator account',
			width: 6,
			default: 'admin',
		},
		{
			type: 'secret-text',
			id: 'password',
			label: 'Password',
			width: 6,
			default: 'admin',
		},
	]
}
