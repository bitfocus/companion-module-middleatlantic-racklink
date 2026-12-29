import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { RackLink } from '../src/racklink.js'
import { UpgradeScripts } from '../src/upgrades.js'

const LOGIN = { username: 'admin', password: 'secret' }

/** A raw server, because the device's replies are too malformed for node:http to send */
async function serve(t, reply) {
	const requests = []
	const server = net.createServer((socket) => {
		socket.on('error', () => {})
		socket.on('data', (data) => {
			requests.push(data.toString())
			socket.end(reply)
		})
	})
	server.listen(0, '127.0.0.1')
	await once(server, 'listening')
	t.after(() => server.close())
	return { host: `127.0.0.1:${server.address().port}`, requests }
}

function connect(t, host) {
	const settled = Promise.withResolvers()
	const logs = []
	const device = new RackLink(
		{ host, ...LOGIN },
		{
			onStatus: (status, message) => status !== 'connecting' && settled.resolve([status, message]),
			onLog: (_level, message) => logs.push(message),
			onSettings: () => {},
		},
	)
	t.after(() => device.destroy())
	device.connect()
	return { device, logs, status: settled.promise }
}

test('reads the settings and switches outlets despite malformed headers', async (t) => {
	const body = JSON.stringify({ deviceSettings: { model: 'RLNK-SW815R', outletCount: '8' } })
	const { host, requests } = await serve(
		t,
		`HTTP/1.1 200 OK\r\nServer: Rack\x01Link\r\nContent-Length: ${body.length}\r\n\r\n${body}`,
	)
	const { device, logs, status } = connect(t, host)
	assert.deepEqual(await status, ['ok', undefined])
	assert.equal(device.outletCount, 8)

	await device.switchOutlet(3, true)
	assert.deepEqual(logs, [])
	const post = requests.at(-1)
	assert.match(post, /^POST \/outletsubmit\.htm HTTP/)
	assert.match(post, /\r\n\r\ncontrolnum=3&command=ON$/)
	assert.match(post, new RegExp(`Authorization: Basic ${btoa('admin:secret')}`))
})

test('an unreadable reply to a command counts as sent', async (t) => {
	const { host } = await serve(t, 'HTTP/1.1 200 OK\r\nBad Header: 1\r\n\r\n')
	const { device, logs } = connect(t, host)
	await device.switchOutlet(1, false)
	assert.deepEqual(logs, [])
})

test('reports a rejected login', async (t) => {
	const { host } = await serve(t, 'HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n')
	assert.deepEqual(await connect(t, host).status, ['authentication_failure', 'Wrong username or password'])
})

test('the upgrade moves the password and makes outlet numbers numeric', () => {
	const action = {
		id: 'a',
		controlId: 'c',
		actionId: 'outlet_on',
		options: { outlet: { isExpression: false, value: '4' } },
	}
	const result = UpgradeScripts[0](
		{ currentConfig: {} },
		{ config: { host: '10.0.0.1', username: 'admin', password: 'pw' }, secrets: null, actions: [action] },
	)
	assert.deepEqual(result.updatedConfig, { host: '10.0.0.1', username: 'admin' })
	assert.deepEqual(result.updatedSecrets, { password: 'pw' })
	assert.equal(result.updatedActions[0].options.outlet.value, 4)
})
