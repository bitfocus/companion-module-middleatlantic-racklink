import http from 'node:http'
import { InstanceStatus } from '@companion-module/base'

const REQUEST_TIMEOUT = 5000
const RETRY_INTERVAL = 30_000
const MAX_RESPONSE_BYTES = 1_000_000

class LoginError extends Error {}

const REASONS = {
	ECONNREFUSED: 'Connection refused',
	EHOSTUNREACH: 'Device not reachable',
	ENETUNREACH: 'Device not reachable',
	ENOTFOUND: 'Address not found',
	ECONNRESET: 'Connection closed by the device',
}
const describeError = (err) => REASONS[err.code] ?? err.message

// The web server sends headers that break the HTTP standard. Those errors mean the device did answer.
const isMalformedReply = (err) => String(err.code).startsWith('HPE_')

export class RackLink {
	/** @type {Record<string, unknown> | undefined} settings as reported by the device */
	settings

	#options
	#events
	#abort = new AbortController()
	#timer

	/**
	 * @param {{ host: string, username: string, password: string }} options
	 * @param {{ onStatus: Function, onLog: Function, onSettings: Function }} events
	 */
	constructor(options, events) {
		this.#options = options
		this.#events = events
	}

	connect() {
		const { host, username, password } = this.#options
		if (!host || !username || !password) {
			this.#events.onStatus(InstanceStatus.BadConfig, 'Enter the address, username and password')
			return
		}
		this.#events.onStatus(InstanceStatus.Connecting)
		void this.#loadSettings()
	}

	destroy() {
		this.#abort.abort()
		clearTimeout(this.#timer)
	}

	/** Undefined until the device has answered */
	get outletCount() {
		return Number(this.settings?.outletCount) || undefined
	}

	async switchOutlet(outlet, on) {
		const { host, username, password } = this.#options
		if (!host || !username || !password) return
		const body = new URLSearchParams({ controlnum: String(outlet), command: on ? 'ON' : 'OFF' }).toString()
		try {
			await this.#request('POST', '/outletsubmit.htm', body)
		} catch (err) {
			if (this.#abort.signal.aborted || isMalformedReply(err)) return
			this.#events.onLog('error', `Outlet ${outlet} was not switched: ${describeError(err)}`)
			this.#fail(err)
		}
	}

	async #loadSettings() {
		try {
			const text = await this.#request('GET', '/assets/js/json/settings.json')
			if (this.#abort.signal.aborted) return
			const settings = parseSettings(text)
			if (!settings) throw new Error('Unexpected reply. Is this a RackLink device?')
			this.settings = settings
			this.#events.onSettings()
			this.#events.onStatus(InstanceStatus.Ok)
		} catch (err) {
			if (!this.#abort.signal.aborted) this.#fail(err)
		}
	}

	#fail(err) {
		if (err instanceof LoginError) this.#events.onStatus(InstanceStatus.AuthenticationFailure, err.message)
		else this.#events.onStatus(InstanceStatus.ConnectionFailure, describeError(err))
		clearTimeout(this.#timer)
		this.#timer = setTimeout(() => void this.#loadSettings(), RETRY_INTERVAL)
	}

	#request(method, path, body) {
		const { host, username, password } = this.#options
		return new Promise((resolve, reject) => {
			const request = http.request(
				`http://${host}${path}`,
				{
					method,
					auth: `${username}:${password}`,
					headers: body
						? { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) }
						: {},
					// fetch has no equivalent, and rejects this device's replies
					insecureHTTPParser: true,
					signal: AbortSignal.any([this.#abort.signal, AbortSignal.timeout(REQUEST_TIMEOUT)]),
				},
				(response) => {
					let text = ''
					response.setEncoding('utf8')
					response.on('data', (chunk) => {
						text += chunk
						if (text.length > MAX_RESPONSE_BYTES) request.destroy(new Error('Reply too long'))
					})
					response.on('error', reject)
					response.on('end', () => {
						const { statusCode } = response
						if (statusCode === 401 || statusCode === 403) reject(new LoginError('Wrong username or password'))
						else if (statusCode === 200 || statusCode === 201) resolve(text)
						else reject(new Error(`The device answered with HTTP ${statusCode}`))
					})
				},
			)
			request.on('error', (err) => reject(err.name === 'TimeoutError' ? new Error('No answer from the device') : err))
			request.end(body)
		})
	}
}

function parseSettings(text) {
	try {
		return JSON.parse(text).deviceSettings
	} catch {
		return undefined
	}
}
