# Govee LAN Controller

A simple Node.js web application to control Govee lights via LAN without API keys.

## Prerequisites

- Node.js installed
- Govee lights with LAN mode enabled in the Govee Home app
- Lights connected to the same local network

## Setup

1. Install dependencies:
```bash
npm install
```

## Running

Start the server:
```bash
npm start
```

Then open your browser to: `http://localhost:3000`

## Features

- **Power Control**: Turn lights on/off
- **Brightness**: Adjust brightness from 1-100%
- **Color Picker**: Choose any color
- **Color Presets**: Quick access to common colors
- **Individual Panel Control**: 9x9 grid for controlling each panel individually (81 panels total)

## How It Works

The application uses UDP broadcast to communicate with your Govee lights on port 4003 using the Govee LAN API protocol. Commands are broadcast to all devices on your local network (192.168.1.255), so all Govee lights with LAN mode enabled will respond. No cloud connection or API key required.

### Individual Panel Control

Individual panel control uses the undocumented `ptReal` command with base64-encoded RGB data for each of the 81 panels. This allows precise control over each panel in your 9x9 grid.

## Files

- `server.js` - Express server and API endpoints
- `govee.js` - Govee UDP communication module
- `public/index.html` - Web interface
- `public/style.css` - Styling
- `public/script.js` - Frontend logic
# govee-udp
