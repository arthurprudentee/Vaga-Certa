import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ContadorTentativas,
  LIMITE_POR_EMAIL,
  LIMITE_POR_IP,
  textoEspera,
} from './limite-tentativas';

/** 429 com o tempo de espera, que o controller devolve no Retry-After. */
export class MuitasTentativasException extends HttpException {
  readonly segundos: number;

  constructor(esperaMs: number) {
    super(
      `Muitas tentativas de login. Tente novamente em ${textoEspera(esperaMs)}.`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
    this.segundos = Math.ceil(esperaMs / 1000);
  }
}

/**
 * Freia quem tenta adivinhar senhas. A contagem fica na memória: some ao
 * reiniciar a API e não é dividida entre várias instâncias (hoje há só uma).
 */
@Injectable()
export class LimiteLoginService {
  private readonly logger = new Logger(LimiteLoginService.name);
  // Email + IP, e não só email: senão qualquer pessoa trancaria a conta de
  // outra errando a senha de propósito.
  private readonly porEmail = new ContadorTentativas(LIMITE_POR_EMAIL);
  private readonly porIp = new ContadorTentativas(LIMITE_POR_IP);

  /** Executa o login se ainda houver tentativas; senão, lança 429. */
  async executar<T>(
    email: string,
    ip: string,
    login: () => Promise<T>,
  ): Promise<T> {
    const chaveEmail = `${ip} ${email.toLowerCase()}`;
    const inicio = Date.now();
    const espera = Math.max(
      this.porEmail.espera(chaveEmail, inicio),
      this.porIp.espera(ip, inicio),
    );
    if (espera > 0) {
      this.logger.warn(`Login recusado por excesso de tentativas (IP ${ip})`);
      throw new MuitasTentativasException(espera);
    }

    this.porEmail.iniciar(chaveEmail, inicio);
    this.porIp.iniciar(ip, inicio);
    let senhaErrada = false;
    try {
      const resposta = await login();
      // Só o par email + IP é zerado. Se o IP também fosse, quem tem uma conta
      // poderia entrar nela de vez em quando para continuar testando as outras.
      this.porEmail.esquecer(chaveEmail);
      return resposta;
    } catch (erro) {
      // Banco fora do ar, por exemplo, não é culpa de quem está entrando.
      senhaErrada = erro instanceof UnauthorizedException;
      throw erro;
    } finally {
      const fim = Date.now();
      this.porEmail.terminar(chaveEmail, senhaErrada, fim);
      this.porIp.terminar(ip, senhaErrada, fim);
    }
  }
}
