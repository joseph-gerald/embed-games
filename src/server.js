const FLAGS = require("./countries");

const GAMES = {
    "flags": {
        "all": FLAGS,
        "current": Object.keys(FLAGS)[Math.floor(Math.random() * Object.keys(FLAGS).length)]
    }
};

let clients = [];

function broadcast(message) {
    clients.forEach(client => {
        client.send(JSON.stringify(message));
    });
}

function handleConnection(client, request) {
    const headers = request.headers;

    clients.push(client);

    function onClose() {
        console.log(`Connection Closed`);
        
        var position = clients.indexOf(client);
        clients.splice(position, 1);
    }

    function sendMessage(message) {
        client.send(JSON.stringify(message));
    }

    function onMessage(data) {
        if (data.indexOf("keepalive") == 0) {
            const count = data.split("/")[1];

            if (isNaN(parseInt(count))) throw Error("Invalid Keepalive");
            return;
        }

        try {
            data = JSON.parse(data);
        } catch (error) {
            throw Error("Invalid JSON");
        }

        if (!data.path) throw Error("Missing path");

        switch (data.path) {
            case "flags":
                switch (data.type) {
                    case "init":
                        sendMessage({ path: "flags", type: "set", data: GAMES.flags.current });
                        break;
                    case "skip":
                        GAMES.flags.current = Object.keys(GAMES.flags.all)[Math.floor(Math.random() * Object.keys(GAMES.flags.all).length)];


                        broadcast({ path: "flags", type: "set", data: GAMES.flags.current });
                        break;
                    case "fail":
                        broadcast({ path: "flags", type: "fail", value: data.value });
                }
                break;
        }
    }

    client.on('message', data => {
        try {
            onMessage(data.toString())
        } catch (error) {
            client.close();
            console.log(error)
        }
    });

    client.on('close', onClose);
}

module.exports = handleConnection;