const { Client, GatewayIntentBits, Partials, PermissionsBitField, ChannelType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const net = require('net');
const fs = require('fs');

const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Channel],
});

let welcomeChannelId = null;
let mcMsgChannelId = null;
let ticketCount = 0;
const extraTicketRoles = [];
const adminRoles = [];

function isAdmin(member) {
  if (member.permissions.has(PermissionsBitField.Flags.Administrator)) return true;
  return member.roles.cache.some(r => adminRoles.includes(r.id));
}

function sendToMinecraft(command) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    socket.setTimeout(5000);
    socket.connect(config.mcBridgePort, '127.0.0.1', () => {
      socket.write(command + '\n');
    });
    socket.on('data', (data) => {
      resolve(data.toString().trim());
      socket.destroy();
    });
    socket.on('timeout', () => { socket.destroy(); reject(new Error('timeout')); });
    socket.on('error', (err) => { reject(err); });
  });
}

client.once('ready', () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);
});

client.on('guildMemberAdd', async (member) => {
  if (!welcomeChannelId) return;
  const channel = member.guild.channels.cache.get(welcomeChannelId);
  if (!channel) return;
  const embed = new EmbedBuilder()
    .setTitle('🎉 მოგესალმებით GMasterSMP-ზე!')
    .setDescription(
      `**${member.user.username}** შემოგვიერთდა!\n\n` +
      `👋 გამარჯობა <@${member.id}>!\n` +
      `📜 გთხოვ წაიკითხო წესები!\n\n` +
      `**სერვერზე ახლა ${member.guild.memberCount} წევრია!**`
    )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setColor('#00FF7F')
    .setFooter({ text: 'GMasterSMP • Welcome!' })
    .setTimestamp();
  await channel.send({ content: `<@${member.id}>`, embeds: [embed] });
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  const content = message.content.trim();

  // ;admin ROLENAME
  if (content.startsWith(';admin ')) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply('❌ მხოლოდ სრული ადმინისტრატორს შეუძლია.');
    }
    const roleName = content.slice(';admin '.length).trim();
    const role = message.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase());
    if (!role) return message.reply(`❌ როლი "${roleName}" ვერ მოიძებნა.`);
    if (!adminRoles.includes(role.id)) {
      adminRoles.push(role.id);
      message.reply(`✅ **${role.name}** დაემატა ადმინ როლებში.`);
    } else {
      message.reply(`ℹ️ **${role.name}** უკვე ადმინ როლია.`);
    }
    return;
  }

  // ;MC-CMD
  if (content.startsWith(';MC-CMD ')) {
    if (!isAdmin(message.member)) return message.reply('❌ არ გაქვს უფლება.');
    const mcCommand = content.slice(';MC-CMD '.length).trim();
    if (!mcCommand) return message.reply('❌ კომანდი ცარიელია!');
    try {
      const result = await sendToMinecraft(mcCommand);
      message.reply(`✅ კომანდი გაიგზავნა: \`/${mcCommand}\`\n📨 ${result || 'OK'}`);
    } catch (e) {
      message.reply(`✅ კომანდი გაიგზავნა: \`/${mcCommand}\`\n⚠️ Plugin Bridge კავშირი ვერ მოხერხდა.`);
    }
    return;
  }

  // ;DC-CMD
  if (content.startsWith(';DC-CMD ')) {
    if (!isAdmin(message.member)) return message.reply('❌ არ გაქვს უფლება.');
    const args = content.slice(';DC-CMD '.length).trim().split(' ');
    const subCmd = args[0]?.toLowerCase();

    if (subCmd === 'clear' && args[1] === 'chat') {
      await message.delete().catch(() => {});
      let deleted = 0;
      let fetched;
      do {
        fetched = await message.channel.messages.fetch({ limit: 100 });
        if (fetched.size === 0) break;
        await message.channel.bulkDelete(fetched, true);
        deleted += fetched.size;
      } while (fetched.size >= 2);
      const confirm = await message.channel.send(`✅ **${deleted}** მესიჯი წაიშალა.`);
      setTimeout(() => confirm.delete().catch(() => {}), 3000);
      return;
    }

    if (subCmd === 'ban') {
      const targetName = args.slice(1).join(' ').trim();
      if (!targetName) return message.reply('❌ `;DC-CMD ban სახელი`');
      const target = message.guild.members.cache.find(
        m => m.user.username.toLowerCase() === targetName.toLowerCase() ||
             m.user.tag.toLowerCase() === targetName.toLowerCase()
      );
      if (!target) return message.reply(`❌ "${targetName}" ვერ მოიძებნა.`);
      if (!target.bannable) return message.reply('❌ ამ მომხმარებლის ბანი შეუძლებელია.');
      await target.ban({ reason: `ბანი: ${message.author.tag}` });
      message.reply(`✅ **${target.user.tag}** დაიბანა.`);
      return;
    }

    if (subCmd === 'mute') {
      const targetName = args[1];
      const timeArg = args[2];
      if (!targetName || !timeArg) return message.reply('❌ `;DC-CMD mute სახელი დრო` (10s/10m/10h/10d)');
      const target = message.guild.members.cache.find(
        m => m.user.username.toLowerCase() === targetName.toLowerCase() ||
             m.user.tag.toLowerCase() === targetName.toLowerCase()
      );
      if (!target) return message.reply(`❌ "${targetName}" ვერ მოიძებნა.`);
      const duration = parseDuration(timeArg);
      if (!duration) return message.reply('❌ დრო არასწორია! გამოიყენე: 10s, 10m, 10h, 10d');
      await target.timeout(duration, `მიუთი: ${message.author.tag}`);
      message.reply(`✅ **${target.user.tag}** დამიუთდა **${timeArg}** ხნით.`);
      return;
    }

    if (subCmd === 'welcome' && args[1] === 'bot' && args[2] === 'here') {
      welcomeChannelId = message.channel.id;
      message.reply(`✅ Welcome ჩანელი: <#${message.channel.id}>`);
      return;
    }

    if (subCmd === 'mc-msg' && args[1] === 'here') {
      mcMsgChannelId = message.channel.id;
      message.reply(`✅ MC Chat ჩანელი: <#${message.channel.id}>`);
      return;
    }

    if (subCmd === 'ticket' && args[1] === 'here') {
      const embed = new EmbedBuilder()
        .setTitle('🎫 Support Ticket')
        .setDescription('დახმარება გჭირდება? შექმენი ტიკეტი!\nდააჭირე ქვემოთ ღილაკს.')
        .setColor('#5865F2')
        .setFooter({ text: 'GMasterSMP • Ticket System' });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('create_ticket').setLabel('📩 Create').setStyle(ButtonStyle.Primary)
      );
      await message.channel.send({ embeds: [embed], components: [row] });
      message.reply('✅ Ticket სისტემა დაყენდა!');
      return;
    }

    if (subCmd === 'ticket' && args[1] && args[1] !== 'here') {
      const roleName = args.slice(1).join(' ');
      const role = message.guild.roles.cache.find(r => r.name.toUpperCase() === roleName.toUpperCase());
      if (!role) return message.reply(`❌ როლი "${roleName}" ვერ მოიძებნა.`);
      if (!extraTicketRoles.includes(role.id)) {
        extraTicketRoles.push(role.id);
        message.reply(`✅ **${role.name}** დაემატა ტიკეტის წვდომას.`);
      } else {
        message.reply(`ℹ️ **${role.name}** უკვე დამატებულია.`);
      }
      return;
    }

    message.reply('❌ უცნობი DC-CMD.');
    return;
  }
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  if (interaction.customId === 'create_ticket') {
    await interaction.deferReply({ ephemeral: true });
    const guild = interaction.guild;
    ticketCount++;
    const overwrites = [
      { id: guild.roles.everyone, deny: [PermissionsBitField.Flags.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
    ];
    guild.roles.cache.forEach(role => {
      if (role.permissions.has(PermissionsBitField.Flags.Administrator)) {
        overwrites.push({ id: role.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory, PermissionsBitField.Flags.ManageChannels] });
      }
    });
    for (const roleId of extraTicketRoles) {
      overwrites.push({ id: roleId, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] });
    }
    const ticketChannel = await guild.channels.create({
      name: `ticket-${ticketCount}`,
      type: ChannelType.GuildText,
      permissionOverwrites: overwrites,
    });
    const embed = new EmbedBuilder()
      .setTitle(`🎫 Ticket #${ticketCount}`)
      .setDescription(`გამარჯობა <@${interaction.user.id}>!\n\nადმინისტრაცია მალე დაგიკავშირდება.\nგთხოვ პრობლემა აღწერე.`)
      .setColor('#00FF7F')
      .setFooter({ text: 'GMasterSMP • Ticket System' })
      .setTimestamp();
    await ticketChannel.send({ content: `<@${interaction.user.id}>`, embeds: [embed] });
    await interaction.editReply({ content: `✅ შენი ტიკეტი: <#${ticketChannel.id}>` });
  }
});

// MC -> Discord chat relay
const tcpServer = net.createServer((socket) => {
  socket.on('error', () => {});
  socket.on('data', async (data) => {
    try {
      const msg = data.toString().trim();
      if (msg && mcMsgChannelId) {
        const channel = client.channels.cache.get(mcMsgChannelId);
        if (channel) await channel.send(`💬 **[MC Chat]** ${msg}`);
      }
      if (!socket.destroyed) socket.write('OK\n');
    } catch (e) {}
  });
});

tcpServer.on('error', (err) => { console.error('TCP error:', err.message); });
tcpServer.listen(config.mcChatPort, '127.0.0.1', () => {
  console.log(`🔌 MC Chat Bridge listening on port ${config.mcChatPort}`);
});

// HTTP server — საიტიდან შეკვეთების მიღება
const http = require('http');
let orderChannelId = null;

const httpServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/order') {
    // Secret key შემოწმება
    const auth = req.headers['authorization'];
    if (auth !== `Bearer ${config.webhookSecret}`) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        // data: { name, item, quantity, message }

        if (!orderChannelId) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: 'Order channel not set. Use ;DC-CMD order-channel here' }));
          return;
        }

        const channel = client.channels.cache.get(orderChannelId);
        if (!channel) {
          res.writeHead(500);
          res.end(JSON.stringify({ error: 'Channel not found' }));
          return;
        }

        const embed = new EmbedBuilder()
          .setTitle('🛒 ახალი შეკვეთა!')
          .addFields(
            { name: '👤 სახელი', value: data.name || 'უცნობი', inline: true },
            { name: '📦 პროდუქტი', value: data.item || 'უცნობი', inline: true },
            { name: '🔢 რაოდენობა', value: String(data.quantity || 1), inline: true },
            { name: '💬 შენიშვნა', value: data.message || 'არ არის', inline: false },
          )
          .setColor('#FFD700')
          .setFooter({ text: 'GMasterSMP • Shop' })
          .setTimestamp();

        await channel.send({ embeds: [embed] });
        res.writeHead(200);
        res.end(JSON.stringify({ success: true }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

httpServer.listen(config.httpPort, '0.0.0.0', () => {
  console.log(`🌐 HTTP server listening on port ${config.httpPort}`);
});

// ;DC-CMD order-channel here — შეკვეთების ჩანელი
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (message.content.trim() === ';DC-CMD order-channel here') {
    if (!isAdmin(message.member)) return message.reply('❌ არ გაქვს უფლება.');
    orderChannelId = message.channel.id;
    message.reply(`✅ შეკვეთების ჩანელი: <#${message.channel.id}>`);
  }
});

function parseDuration(str) {
  const match = str.match(/^(\d+)(s|m|h|d|y)$/);
  if (!match) return null;
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000, y: 31536000000 };
  return Math.min(parseInt(match[1]) * multipliers[match[2]], 28 * 24 * 3600000);
}

process.on('uncaughtException', (err) => { console.error('⚠️ Error:', err.message); });
process.on('unhandledRejection', (reason) => { console.error('⚠️ Rejection:', reason); });

client.login(config.token);