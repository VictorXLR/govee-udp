const dgram = require('dgram');

const GOVEE_PORT = 4003;
const BROADCAST_ADDR = '192.168.1.255';

/**
 * Send a command to Govee devices via UDP broadcast
 * @param {object} command - Command object to send
 */
function sendCommand(command) {
  return new Promise((resolve, reject) => {
    const client = dgram.createSocket('udp4');

    client.bind(() => {
      client.setBroadcast(true);

      const message = JSON.stringify(command);
      const buffer = Buffer.from(message);

      client.send(buffer, 0, buffer.length, GOVEE_PORT, BROADCAST_ADDR, (err) => {
        client.close();
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  });
}

/**
 * Turn the light on or off
 * @param {boolean} on - true for on, false for off
 */
async function turnLight(on) {
  const command = {
    msg: {
      cmd: 'turn',
      data: {
        value: on ? 1 : 0
      }
    }
  };
  return sendCommand(command);
}

/**
 * Set brightness (1-100)
 * @param {number} brightness - Brightness level (1-100)
 */
async function setBrightness(brightness) {
  const command = {
    msg: {
      cmd: 'brightness',
      data: {
        value: Math.max(1, Math.min(100, brightness))
      }
    }
  };
  return sendCommand(command);
}

/**
 * Set RGB color
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 */
async function setColor(r, g, b) {
  const command = {
    msg: {
      cmd: 'colorwc',
      data: {
        color: {
          r: Math.max(0, Math.min(255, r)),
          g: Math.max(0, Math.min(255, g)),
          b: Math.max(0, Math.min(255, b))
        }
      }
    }
  };
  return sendCommand(command);
}

/**
 * Get device status
 */
async function getStatus() {
  const command = {
    msg: {
      cmd: 'devStatus',
      data: {}
    }
  };
  return sendCommand(command);
}

/**
 * Calculate XOR checksum for BLE packet
 * @param {Buffer} buffer - The buffer to calculate checksum for
 */
function calculateChecksum(buffer) {
  let xor = 0;
  for (let i = 0; i < buffer.length; i++) {
    xor ^= buffer[i];
  }
  return xor;
}

/**
 * Create a BLE packet for segment/panel data
 * @param {Buffer} colorData - RGB color data
 * @param {number} segmentId - Segment identifier
 */
function createSegmentPacket(colorData, segmentId = 0) {
  const packets = [];
  let dataOffset = 0;
  let packetIndex = 0;

  while (dataOffset < colorData.length) {
    const packet = Buffer.alloc(20);

    // Multi-packet command
    packet[0] = 0xa3;
    packet[1] = packetIndex;
    packet[2] = segmentId;

    // Copy RGB data (up to 16 bytes)
    const bytesToCopy = Math.min(16, colorData.length - dataOffset);
    colorData.copy(packet, 3, dataOffset, dataOffset + bytesToCopy);

    // Zero-pad
    if (bytesToCopy < 16) {
      packet.fill(0, 3 + bytesToCopy, 19);
    }

    // Checksum
    packet[19] = calculateChecksum(packet.slice(0, 19));

    packets.push(packet.toString('base64'));
    dataOffset += bytesToCopy;
    packetIndex++;
  }

  return packets;
}

/**
 * Set individual panel colors using ptReal command
 * @param {Array} panelColors - Array of {r, g, b} objects for each panel (81 panels)
 * Grid is 9x9 displayed as 5x9 (45 panels) + 4x9 (36 panels)
 */
async function setPanels(panelColors) {
  // Split into two grids: 5x9 (0-44) and 4x9 (45-80)
  const grid1Colors = panelColors.slice(0, 45); // 5x9 = 45 panels
  const grid2Colors = panelColors.slice(45, 81); // 4x9 = 36 panels

  // Convert to RGB buffers
  const grid1Buffer = Buffer.alloc(grid1Colors.length * 3);
  const grid2Buffer = Buffer.alloc(grid2Colors.length * 3);

  let offset1 = 0;
  for (const color of grid1Colors) {
    grid1Buffer[offset1++] = Math.max(0, Math.min(255, color.r || 0));
    grid1Buffer[offset1++] = Math.max(0, Math.min(255, color.g || 0));
    grid1Buffer[offset1++] = Math.max(0, Math.min(255, color.b || 0));
  }

  let offset2 = 0;
  for (const color of grid2Colors) {
    grid2Buffer[offset2++] = Math.max(0, Math.min(255, color.r || 0));
    grid2Buffer[offset2++] = Math.max(0, Math.min(255, color.g || 0));
    grid2Buffer[offset2++] = Math.max(0, Math.min(255, color.b || 0));
  }

  // Create packets for both grids
  const packets1 = createSegmentPacket(grid1Buffer, 0);
  const packets2 = createSegmentPacket(grid2Buffer, 1);

  // Send grid 1
  await sendCommand({
    msg: {
      cmd: 'ptReal',
      data: {
        command: packets1
      }
    }
  });

  // Small delay between grids
  await new Promise(resolve => setTimeout(resolve, 50));

  // Send grid 2
  await sendCommand({
    msg: {
      cmd: 'ptReal',
      data: {
        command: packets2
      }
    }
  });
}

module.exports = {
  turnLight,
  setBrightness,
  setColor,
  getStatus,
  setPanels
};
