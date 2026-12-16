# Amplify Tune

Amplify Tune helps solo builders and small teams see which AWS Amplify Gen 3 Basic allowance is under the most pressure. Start with a sample or enter a monthly workload, compare three optimization choices, and export a Markdown plan.

## Run locally

Use Node.js 24 and any static HTTP server. From this directory:

```sh
node --test model.test.mjs
node build.mjs
python -m http.server 4173 --directory dist
```

Open `http://localhost:4173`. The build copies four browser assets into `dist` and installs no dependencies. Python is only used by the example local server.

## What the estimates cover

| Allowance | Monthly estimate |
| --- | --- |
| Data transfer | Page views × delivered MB per view ÷ 1,000 |
| CDN requests | Page views × average requests per view |
| Hosting compute duration | Deploys × vCPU-minutes per build ÷ 60 + server vCPU-hours |

The model covers three allowances. AWS also tracks compute memory and backend usage. Use account-wide input estimates and check the AWS console for measured usage. Optimization percentages are assumptions. Input stays in the current browser tab, and the Markdown export is generated on the device. [AWS sizing and pricing documentation](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)

## Deploy to Amplify Gen 3

Use the Basic plan in your AWS account. With the latest AWS CLI v2 and working AWS credentials, run the following commands from the source directory. `create` binds the configuration to your Amplify app. For an existing app, use its bound configuration.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex
aws amplifygen3 app list
node build.mjs
aws amplifygen3 create --name amplify-tune
aws amplifygen3 deploy --prebuilt dist
```

Check the preview URL returned by the CLI. With the account owner's approval, deploy the tested build to production with `aws amplifygen3 deploy --env production --prebuilt dist`. Use the public production URL supplied by the CLI for judging. [AWS agent deployment guide](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html)

## License

MIT. See [LICENSE](LICENSE).
