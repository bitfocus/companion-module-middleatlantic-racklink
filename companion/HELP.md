# Middle Atlantic RackLink

Switches the outlets of Middle Atlantic RackLink power units through their web page.

## Setup

Enter the address of the device, and the username and password of an administrator account.
These are the same as for the device's web page.

## Actions

- **Turn Outlet On** and **Turn Outlet Off**
- **Turn All Outlets On** and **Turn All Outlets Off** switch every outlet at the same time, without a delay between them.

The outlet number can use variables and expressions.

## Variables

Model, outlet count, device name, description, location, power-up sequence and firmware version. They are read when the connection starts.

## If it doesn't connect

The connection status shows the reason, and the connection tries again every 30 seconds.

- **Wrong username or password:** check that you can log in to the device's web page with the same account.
- **The device answered with HTTP 404:** the device has a different web page. Models with newer firmware may not be supported.
