import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { getConfigFields } from './config.js'
import { RackLink } from './racklink.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariableValues, VARIABLES } from './variables.js'

export { UpgradeScripts }

export default class RackLinkInstance extends InstanceBase {
	/** @type {RackLink | undefined} */
	device

	async init(config, _isFirstInit, secrets) {
		this.setActionDefinitions(getActions(this))
		this.setVariableDefinitions(VARIABLES)
		await this.configUpdated(config, secrets)
	}

	async configUpdated(config, secrets) {
		await this.destroy()
		const device = new RackLink(
			{ host: config.host, username: config.username, password: secrets?.password },
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onSettings: () => this.setVariableValues(getVariableValues(device.settings)),
			},
		)
		this.device = device
		device.connect()
	}

	async destroy() {
		this.device?.destroy()
		this.device = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}
}
