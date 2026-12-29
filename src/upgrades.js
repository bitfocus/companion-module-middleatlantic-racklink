// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: the password moved to the secrets store, and outlet numbers were text
	(_context, { config, secrets, actions }) => {
		const result = { updatedConfig: null, updatedSecrets: null, updatedActions: [], updatedFeedbacks: [] }
		if (config?.password !== undefined) {
			result.updatedSecrets = { ...secrets, password: secrets?.password || config.password }
			delete config.password
			result.updatedConfig = config
		}
		for (const action of actions) {
			const outlet = action.options.outlet
			if (typeof outlet?.value !== 'string' || outlet.isExpression || !Number(outlet.value)) continue
			outlet.value = Number(outlet.value)
			result.updatedActions.push(action)
		}
		return result
	},
]
